// Multi-turn checkout test: does the confirmation gate appear when the user
// supplies everything and then confirms? Carries conversation history like the UI.
const BASE = process.argv[2] ?? "https://malli-tharakatks-projects.vercel.app";
/* eslint-disable @typescript-eslint/no-explicit-any */

const cart = [
  { productId: "GIFTSET00572", name: "Radiant Diya Saree Gift Box", price: 19000, quantity: 1 },
];

async function turn(messages: any[]) {
  const res = await fetch(`${BASE}/api/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ messages, cart }),
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok || !res.body) return { txt: "", tools: [] as string[], parts: [] as any[] };
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  let txt = "";
  const tools: string[] = [];
  const parts: any[] = [];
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
        if (ev.type === "tool-input-available") {
          tools.push(ev.toolName);
          parts.push({ type: `tool-${ev.toolName}`, toolCallId: ev.toolCallId, state: "output-available", input: ev.input, output: synthOutput(ev.toolName) });
        }
      } catch {}
    }
  }
  return { txt, tools, parts };
}

// minimal synthetic tool outputs so the assistant message is well-formed for the next turn
function synthOutput(name: string): any {
  if (name === "listDeliveryCities") return { ok: true, cities: [{ name: "Kandy", aliases: [] }] };
  if (name === "checkDelivery") return { ok: true, check: { city: "Kandy", checkedDate: "2026-07-02", available: true, rate: 1075, currency: "LKR", reason: null, nextAvailableDate: null, perishableWarning: null } };
  if (name === "requestOrderConfirmation") return { confirmed: false };
  return { ok: true };
}

const u = (text: string, id: string) => ({ id, role: "user", parts: [{ type: "text", text }] });

console.log("turn 1: full checkout details…");
const t1 = await turn([
  u("Checkout my cart. Recipient Nimal Perera, phone 0771234567, address 5 Lake Road, deliver to Kandy on 2026-07-02, from Tharaka, no gift message.", "u1"),
]);
console.log(`  tools: [${t1.tools}]`);
console.log(`  reply: ${t1.txt.slice(0, 140).replace(/\n/g, " ")}`);

let reachedGate = t1.tools.includes("requestOrderConfirmation");
if (!reachedGate) {
  console.log("\nturn 2: nudge to confirm…");
  const assistant = { id: "a1", role: "assistant", parts: t1.parts.length ? t1.parts : [{ type: "text", text: t1.txt }] };
  const t2 = await turn([
    u("Checkout my cart. Recipient Nimal Perera, phone 0771234567, address 5 Lake Road, deliver to Kandy on 2026-07-02, from Tharaka, no gift message.", "u1"),
    assistant,
    u("Yes, everything is correct — please show me the final summary to confirm.", "u2"),
  ]);
  console.log(`  tools: [${t2.tools}]`);
  console.log(`  reply: ${t2.txt.slice(0, 140).replace(/\n/g, " ")}`);
  reachedGate = t2.tools.includes("requestOrderConfirmation");
}

console.log(`\n${reachedGate ? "PASS — confirmation gate reached (createOrder still requires a click)" : "PARTIAL — gate not reached in 2 turns"}`);
