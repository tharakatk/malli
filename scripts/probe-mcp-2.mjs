// Follow-up probe: product detail, delivery check, catalog coverage
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const out = { probedAt: new Date().toISOString(), samples: {} };
const client = new Client({ name: "malli-probe", version: "0.0.2" });
await client.connect(
  new StreamableHTTPClientTransport(new URL("https://mcp.kapruka.com/mcp"))
);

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
      parsed = text;
    }
    out.samples[key] = { params, isError: !!res.isError, parsed };
  } catch (e) {
    out.samples[key] = { params, error: String(e) };
  }
  await new Promise((r) => setTimeout(r, 1500));
}

await probe("get_product_saree", "kapruka_get_product", { product_id: "GIFTSET00572" });
await probe("check_delivery_kandy", "kapruka_check_delivery", {
  city: "Kandy",
  delivery_date: "2026-06-20",
  product_id: "GIFTSET00572",
});
// catalog coverage — how does search behave for common gift terms?
for (const q of ["cake", "flowers", "chocolate", "perfume", "shirt", "jewellery"]) {
  await probe(`search_${q}`, "kapruka_search_products", { q, limit: 2 });
}
// does delivery check fail gracefully on a Poya day?
await probe("check_delivery_poya", "kapruka_check_delivery", {
  city: "Colombo 03",
  delivery_date: "2026-06-29",
});

await client.close();
console.log(JSON.stringify(out, null, 2));
