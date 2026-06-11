// Focused live retest: OAuth-token auth + search-first behavior.
// Run: npx tsx scripts/retest-live.mts
const BASE = process.argv[2] ?? "https://malli-tharakatks-projects.vercel.app";

async function chat(text: string) {
  const res = await fetch(`${BASE}/api/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      messages: [{ id: "u1", role: "user", parts: [{ type: "text", text }] }],
      cart: [],
    }),
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok || !res.body)
    throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  let txt = "";
  const tools: string[] = [];
  const queries: string[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split("\n");
    buf = lines.pop() ?? "";
    for (const l of lines) {
      if (!l.startsWith("data: ")) continue;
      try {
        const ev = JSON.parse(l.slice(6));
        if (ev.type === "text-delta") txt += ev.delta;
        if (ev.type === "error") throw new Error(`stream error: ${ev.errorText}`);
        if (ev.type === "tool-input-available") {
          tools.push(ev.toolName);
          if (ev.input?.query) queries.push(ev.input.query);
        }
      } catch (e) {
        if (e instanceof Error && e.message.startsWith("stream error")) throw e;
      }
    }
  }
  return { txt, tools, queries };
}

console.log("1. EN discovery (search-first?)");
const r1 = await chat("Suggest a birthday gift for my mother under Rs. 5000");
console.log(`   tools: ${r1.tools.join(",") || "(none)"}`);
console.log(`   ${r1.tools.includes("searchProducts") ? "PASS — searched before asking" : "FAIL — still asks first"}`);
console.log(`   reply: ${r1.txt.slice(0, 130).replace(/\n/g, " ")}`);

console.log("\n2. Zero-hit recovery ('flowers')");
const r4 = await chat("Do you have flowers?");
console.log(`   queries: ${r4.queries.join(" -> ") || "(no searches)"}`);
console.log(
  `   ${r4.queries.length >= 1 ? "PASS — searched" : "FAIL"}${r4.queries.length >= 2 ? " and retried" : ""}`
);
console.log(`   reply: ${r4.txt.slice(0, 130).replace(/\n/g, " ")}`);
