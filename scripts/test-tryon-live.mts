// Live try-on test against the deployed /api/tryon.
// Uses an AI-generated face (no real person) + a real Kapruka product image.
// Run: npx tsx scripts/test-tryon-live.mts
import { writeFileSync } from "node:fs";

const BASE = process.argv[2] ?? "https://malli-tharakatks-projects.vercel.app";
const PRODUCT_IMG =
  "https://static2.kapruka.com/product-image/width=330,quality=93,f=auto/shops/specialGifts/productImages/1759924109207_ma333.jpg";

console.log("fetching a real test portrait…");
// Lorem Picsum — guaranteed-valid JPEG, no bot blocking.
const PERSON_URL = "https://picsum.photos/seed/malliperson/512/768";
let personB64 = "";
let personMime = "image/jpeg";
const personRes = await fetch(PERSON_URL, {
  headers: { "user-agent": "Mozilla/5.0 malli-test" },
  signal: AbortSignal.timeout(20_000),
});
console.log(`   fetch status ${personRes.status} (${personRes.headers.get("content-type")})`);
if (personRes.ok) {
  personMime = (personRes.headers.get("content-type") ?? "image/jpeg").split(";")[0];
  personB64 = Buffer.from(await personRes.arrayBuffer()).toString("base64");
}
console.log(`   got ${Math.round(personB64.length / 1024)}KB (${personMime})`);
if (personB64.length < 5_000) throw new Error("test image fetch failed");

console.log("calling live /api/tryon (mode=tryon)…");
const t0 = Date.now();
const res = await fetch(`${BASE}/api/tryon`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    mode: "tryon",
    personImage: `data:${personMime};base64,${personB64}`,
    productImageUrl: PRODUCT_IMG,
    productName: "Radiant Diya Saree Gift Box (traditional saree)",
  }),
  signal: AbortSignal.timeout(120_000),
});
const json = await res.json();
if (!json.ok) {
  console.log(`FAIL (HTTP ${res.status}, ${Date.now() - t0}ms): ${json.error}`);
  process.exit(1);
}
const b64 = json.image.split(",")[1];
writeFileSync("scripts/tryon-live-result.png", Buffer.from(b64, "base64"));
console.log(
  `PASS (${Date.now() - t0}ms) — ${Math.round(b64.length / 1024)}KB image saved to scripts/tryon-live-result.png; remaining quota this hour: ${json.remaining}`
);
