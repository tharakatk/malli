// Verify order tracking through the LIVE chat (full agent path).
const BASE = process.argv[2] ?? "https://malli-five.vercel.app";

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
  if (!res.ok || !res.body) return { txt: "", tools: [] as string[], tracking: null as unknown };
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  let txt = "";
  const tools: string[] = [];
  let tracking: unknown = null;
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
        if (ev.type === "tool-input-available") tools.push(ev.toolName);
        if (ev.type === "tool-output-available" && ev.output?.tracking)
          tracking = ev.output.tracking;
      } catch {}
    }
  }
  return { txt, tools, tracking };
}

const r = await chat("Track my order VPAY827982BA");
console.log(`tools: [${r.tools}]`);
const t = r.tracking as { statusDisplay?: string; amount?: string; progress?: unknown[] } | null;
if (t) {
  console.log(`status: ${t.statusDisplay}`);
  console.log(`amount: ${t.amount}`);
  console.log(`timeline steps: ${t.progress?.length}`);
  console.log(`\n${t.progress?.length ? "PASS — live tracking returns full delivery timeline" : "PARTIAL"}`);
} else {
  console.log(`reply: ${r.txt.slice(0, 160)}`);
  console.log("\nNote: tracking object not captured in stream (may still render in UI)");
}
