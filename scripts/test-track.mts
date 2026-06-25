// Verify the Kapruka test order number renders through our tracking parser.
// Run: npx tsx scripts/test-track.mts
import { callKaprukaTool } from "../lib/kapruka/client";
import { parseTracking } from "../lib/kapruka/shapes";

const ORDER = "VPAY827982BA";
const raw = await callKaprukaTool("kapruka_track_order", { order_number: ORDER });
console.log("--- raw payload ---");
console.log(raw.slice(0, 600));
console.log("\n--- parsed ---");
const t = parseTracking(raw);
if (!t) {
  console.log("FAIL — parser returned null");
  process.exit(1);
}
console.log(JSON.stringify(t, null, 2));
console.log(
  `\n${t.progress.length > 0 ? "PASS" : "PARTIAL"} — ${t.statusDisplay}, ${t.progress.length} timeline steps, ${t.items.length} items`
);
