// Day-1 probe of the live Kapruka MCP — dumps sample payloads (JSON format)
// Usage: node scripts/probe-mcp.mjs > scripts/probe-output.json
// NOTE: all tool arguments must be wrapped as { params: {...} }
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const URL_ = new URL("https://mcp.kapruka.com/mcp");
const out = { probedAt: new Date().toISOString(), samples: {} };

const client = new Client({ name: "malli-probe", version: "0.0.1" });
await client.connect(new StreamableHTTPClientTransport(URL_));

async function probe(key, name, params) {
  try {
    const res = await client.callTool({
      name,
      arguments: { params: { ...params, response_format: "json" } },
    });
    const text = res.content?.[0]?.text ?? "";
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text; // keep raw string if not JSON
    }
    out.samples[key] = { params, isError: !!res.isError, parsed };
  } catch (e) {
    out.samples[key] = { params, error: String(e) };
  }
  await new Promise((r) => setTimeout(r, 1500)); // stay under 60 req/min
}

await probe("categories", "kapruka_list_categories", { depth: 2 });
await probe("search_cake", "kapruka_search_products", { q: "birthday cake", limit: 3 });
await probe("search_saree", "kapruka_search_products", { q: "saree", limit: 3 });
await probe("search_watch", "kapruka_search_products", { q: "watch", limit: 3 });
await probe("cities_kandy", "kapruka_list_delivery_cities", { query: "Kandy", limit: 5 });

const firstId = out.samples["search_cake"]?.parsed?.results?.[0]?.id;
if (firstId) {
  await probe("get_product", "kapruka_get_product", { product_id: firstId });
  await probe("check_delivery", "kapruka_check_delivery", {
    city: "Kandy",
    delivery_date: "2026-06-20",
    product_id: firstId,
  });
}

await client.close();
console.log(JSON.stringify(out, null, 2));
