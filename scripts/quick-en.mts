// Quick English smoke test on the live deployment.
const BASE = process.argv[2] ?? "https://malli-tharakatks-projects.vercel.app";
const res = await fetch(`${BASE}/api/chat`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    messages: [
      { id: "u1", role: "user", parts: [{ type: "text", text: "Hi! What can you help me with?" }] },
    ],
    cart: [],
  }),
  signal: AbortSignal.timeout(90_000),
});
console.log("HTTP", res.status);
if (!res.body) process.exit(1);
const reader = res.body.getReader();
const dec = new TextDecoder();
let buf = "";
let txt = "";
let err = "";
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
      if (ev.type === "error") err = String(ev.errorText);
    } catch {}
  }
}
console.log("text:", txt.slice(0, 120).replace(/\n/g, " ") || "(empty)");
console.log("err:", err || "-");
