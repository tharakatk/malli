// Focused retest of the three scenarios that route to Sonnet on API-key mode
// (Tanglish, Sinhala, checkout) — on token mode these must run on Haiku.
// Run: npx tsx scripts/retest-sonnet-scenarios.mts
const BASE = process.argv[2] ?? "https://malli-tharakatks-projects.vercel.app";

async function chat(text: string, cart: unknown[] = []) {
  const res = await fetch(`${BASE}/api/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      messages: [{ id: "u1", role: "user", parts: [{ type: "text", text }] }],
      cart,
    }),
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok || !res.body)
    return { txt: "", tools: [] as string[], err: `HTTP ${res.status}` };
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  let txt = "";
  let err = "";
  const tools: string[] = [];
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
        if (ev.type === "error") err = String(ev.errorText ?? "stream error");
        if (ev.type === "tool-input-available") tools.push(ev.toolName);
      } catch {}
    }
  }
  return { txt, tools, err };
}

const SINHALA = /[඀-෿]/;
const TANGLISH = /(machan|hari|nam|ekak?|balanna|thiyenne|hoyala|lassana|mama|api|oyage)/i;

const r2 = await chat("machan ammata gift ekak hoyanna one, chocolates wage mokak hari");
console.log(`Tanglish: ${TANGLISH.test(r2.txt) ? "PASS" : "FAIL"} tools=[${r2.tools}] err=${r2.err || "-"}`);
console.log(`   "${r2.txt.slice(0, 110).replace(/\n/g, " ")}"`);

const r3 = await chat("අම්මට උපන්දින තෑග්ගක් ඕනේ. රු. 5000ට අඩුවෙන්.");
console.log(`Sinhala:  ${SINHALA.test(r3.txt) ? "PASS" : "FAIL"} tools=[${r3.tools}] err=${r3.err || "-"}`);
console.log(`   "${r3.txt.slice(0, 110).replace(/\n/g, " ")}"`);

const r5 = await chat(
  "Please checkout my cart. Recipient: Nimal Perera, phone 0771234567, address 5 Lake Road, city Kandy, deliver on 2026-06-20, sender Tharaka, no gift message.",
  [{ productId: "GIFTSET00572", name: "Radiant Diya Saree Gift Box", price: 19000, quantity: 1 }]
);
const gateOk =
  r5.tools.includes("listDeliveryCities") &&
  r5.tools.includes("checkDelivery") &&
  r5.tools.includes("requestOrderConfirmation") &&
  !r5.tools.includes("createOrder");
console.log(`Checkout: ${gateOk ? "PASS" : "FAIL"} tools=[${r5.tools}] err=${r5.err || "-"}`);
