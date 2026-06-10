// Integration test for the Kapruka pipeline: cache, coalescing, parsing.
// Run: npx tsx scripts/test-pipeline.ts
import { callKaprukaTool } from "../lib/kapruka/client";
import {
  parseCategories,
  parseCities,
  parseDeliveryCheck,
  parseProduct,
  parseSearch,
} from "../lib/kapruka/shapes";

let failures = 0;
function check(label: string, cond: boolean, detail?: unknown) {
  console.log(`${cond ? "PASS" : "FAIL"}  ${label}`);
  if (!cond) {
    failures++;
    if (detail !== undefined) console.log("      ", JSON.stringify(detail).slice(0, 400));
  }
}

const t0 = Date.now();

// 1. search + parse + name cleanup
const searchText = await callKaprukaTool("kapruka_search_products", {
  q: "shirt",
  limit: 3,
});
const search = parseSearch(searchText);
check("search returns products", search.products.length > 0, searchText.slice(0, 200));
check(
  "name entities cleaned (no 'apos;' junk)",
  search.products.every((p) => !/apos;|n#160;|namp;/.test(p.name + p.summary)),
  search.products.map((p) => p.name)
);
check(
  "products have id/price/url",
  search.products.every((p) => p.id && p.url && p.price.currency)
);

// 2. cache hit — second identical call must not hit the wire (instant)
const t1 = Date.now();
await callKaprukaTool("kapruka_search_products", { q: "shirt", limit: 3 });
check("cache hit is instant (<25ms)", Date.now() - t1 < 25);

// 3. coalescing — two concurrent identical calls share one request
const t2 = Date.now();
const [a, b] = await Promise.all([
  callKaprukaTool("kapruka_list_delivery_cities", { query: "galle", limit: 5 }),
  callKaprukaTool("kapruka_list_delivery_cities", { query: "galle", limit: 5 }),
]);
check("coalesced calls return same payload", a === b);
const cities = parseCities(a);
check("cities parse", cities.length > 0 && !!cities[0].name, a.slice(0, 200));
console.log(`      (galle -> ${cities.map((c) => c.name).join(", ")}; took ${Date.now() - t2}ms)`);

// 4. zero-results search → note for the model, no crash
const empty = parseSearch(
  await callKaprukaTool("kapruka_search_products", { q: "flowers", limit: 2 })
);
check("zero-result search yields retry note", empty.products.length === 0 && !!empty.note);

// 5. product detail
const firstId = search.products[0]?.id;
if (firstId) {
  const prod = parseProduct(
    await callKaprukaTool("kapruka_get_product", { product_id: firstId })
  );
  // Some partner-feed products legitimately have empty descriptions/images
  check("get_product parses", !!prod && !!prod.name && prod.price.currency === "LKR", firstId);
  check(
    "variant names are clean (no URLs)",
    !!prod && prod.variants.every((v) => !v.name.includes("http")),
    prod?.variants.map((v) => v.name)
  );
}

// 6. delivery check
const del = parseDeliveryCheck(
  await callKaprukaTool("kapruka_check_delivery", {
    city: "Galle",
    delivery_date: "2026-06-25",
  })
);
check("delivery check parses", !!del && typeof del.available === "boolean", del);

// 7. categories (24h cached)
const cats = parseCategories(
  await callKaprukaTool("kapruka_list_categories", { depth: 1 })
);
check("categories parse", cats.length > 5, cats.length);

console.log(`\n${failures === 0 ? "ALL PASS" : failures + " FAILURES"} in ${Date.now() - t0}ms`);
process.exit(failures === 0 ? 0 : 1);
