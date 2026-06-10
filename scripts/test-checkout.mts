// Phase 3 milestone test: full checkout chain against the live MCP.
// search → validate city → check delivery → create one real (unpaid) guest order.
// The pay link expires in 60 min; nothing is charged.
// Run: npx tsx scripts/test-checkout.mts
import { callKaprukaTool } from "../lib/kapruka/client";
import {
  parseCities,
  parseDeliveryCheck,
  parseOrderCreated,
  parseSearch,
} from "../lib/kapruka/shapes";

// 1. find a cheap product
const search = parseSearch(
  await callKaprukaTool("kapruka_search_products", {
    q: "chocolate",
    limit: 5,
    sort: "price_asc",
    in_stock_only: true,
  })
);
const product = search.products.find((p) => p.inStock && p.price.amount);
if (!product) throw new Error("no in-stock product found");
console.log(`product: ${product.id} — ${product.name} @ Rs.${product.price.amount}`);

// 2. validate city
const cities = parseCities(
  await callKaprukaTool("kapruka_list_delivery_cities", { query: "colombo 03", limit: 5 })
);
const city = cities[0]?.name;
if (!city) throw new Error("city validation failed");
console.log(`city: ${city}`);

// 3. check delivery date (one week out)
const date = new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10);
const check = parseDeliveryCheck(
  await callKaprukaTool("kapruka_check_delivery", {
    city,
    delivery_date: date,
    product_id: product.id,
  })
);
if (!check) throw new Error("delivery check parse failed");
console.log(
  `delivery ${date}: available=${check.available} rate=Rs.${check.rate}` +
    (check.perishableWarning ? ` warn=${check.perishableWarning}` : "")
);
const useDate = check.available ? date : (check.nextAvailableDate ?? date);

// 4. create the order
const orderText = await callKaprukaTool("kapruka_create_order", {
  cart: [{ product_id: product.id, quantity: 1 }],
  recipient: { name: "Malli Test", phone: "0770000000" },
  delivery: {
    address: "123 Test Lane (integration test — do not fulfil)",
    city,
    location_type: "house",
    date: useDate,
    instructions: "TEST ORDER from Kapruka Agent Challenge build — will not be paid.",
  },
  sender: { name: "Malli Dev", anonymous: false },
  gift_message: "Test gift message — checking the happy path!",
});
const order = parseOrderCreated(orderText);
if (!order) {
  console.error("create_order raw response:", orderText.slice(0, 500));
  throw new Error("order parse failed");
}
console.log(`\nORDER CREATED`);
console.log(`  ref:        ${order.orderRef}`);
console.log(`  items:      Rs.${order.itemsTotal}`);
console.log(`  delivery:   Rs.${order.deliveryFee}`);
console.log(`  total:      Rs.${order.grandTotal} ${order.currency}`);
console.log(`  expires:    ${order.expiresAt}`);
console.log(`  pay link:   ${order.checkoutUrl}`);
console.log(`\nMILESTONE PASS — full discovery → pay-link chain works.`);
