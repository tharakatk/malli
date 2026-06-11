// Remote test pass against the DEPLOYED app — talks to /api/chat exactly like
// the browser client does and inspects the UIMessage stream.
// Run: npx tsx scripts/test-live.mts https://malli-tharakatks-projects.vercel.app
/* eslint-disable @typescript-eslint/no-explicit-any */

const BASE = process.argv[2] ?? "https://malli-tharakatks-projects.vercel.app";

interface StreamResult {
  text: string;
  tools: string[]; // toolNames in call order
  toolInputs: Record<string, any[]>;
  events: number;
  ms: number;
}

async function chat(
  messages: any[],
  cart: any[] = []
): Promise<StreamResult> {
  const t0 = Date.now();
  const res = await fetch(`${BASE}/api/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ messages, cart }),
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok || !res.body) {
    throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  const out: StreamResult = { text: "", tools: [], toolInputs: {}, events: 0, ms: 0 };
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      const payload = line.slice(6).trim();
      if (payload === "[DONE]") continue;
      try {
        const ev = JSON.parse(payload);
        out.events++;
        if (ev.type === "text-delta" && typeof ev.delta === "string")
          out.text += ev.delta;
        if (ev.type === "tool-input-available" && ev.toolName) {
          out.tools.push(ev.toolName);
          (out.toolInputs[ev.toolName] ??= []).push(ev.input);
        }
      } catch {}
    }
  }
  out.ms = Date.now() - t0;
  return out;
}

const user = (text: string, id: string) => ({
  id,
  role: "user",
  parts: [{ type: "text", text }],
});

let pass = 0;
let fail = 0;
function check(label: string, cond: boolean, detail = "") {
  console.log(`${cond ? "PASS" : "FAIL"}  ${label}${detail ? `  [${detail}]` : ""}`);
  cond ? pass++ : fail++;
}
const SINHALA = /[඀-෿]/;

// ---- 1. EN discovery ----
console.log("\n— 1. English discovery —");
const r1 = await chat([user("Suggest a birthday gift for my mother under Rs. 5000", "u1")]);
check("searchProducts called", r1.tools.includes("searchProducts"), r1.tools.join(","));
check("reply is short guidance (not a catalog dump)", r1.text.length > 0 && r1.text.length < 900, `${r1.text.length} chars`);
check("no raw URLs in prose", !/https?:\/\//.test(r1.text));
console.log(`   (${r1.ms}ms) "${r1.text.slice(0, 140).replace(/\n/g, " ")}..."`);

// ---- 2. Tanglish ----
console.log("\n— 2. Tanglish —");
const r2 = await chat([user("machan ammata gift ekak hoyanna one, chocolates wage mokak hari", "u2")]);
const tanglishWords = /(machan|hari|nam|eka|ekak|balanna|thiyenne|hoyala|lassana|oyage|mama|api)/i;
check("replies in Tanglish register", tanglishWords.test(r2.text), r2.text.slice(0, 80));
check("searched the catalog", r2.tools.includes("searchProducts"), r2.tools.join(","));

// ---- 3. Sinhala script ----
console.log("\n— 3. Sinhala —");
const r3 = await chat([user("අම්මට උපන්දින තෑග්ගක් ඕනේ. රු. 5000ට අඩුවෙන්.", "u3")]);
check("replies in Sinhala script", SINHALA.test(r3.text), r3.text.slice(0, 80));

// ---- 4. Zero-hit search recovery ----
console.log("\n— 4. Zero-hit recovery —");
const r4 = await chat([user("Do you have flowers?", "u4")]);
const searches4 = r4.toolInputs.searchProducts ?? [];
check(
  "retried search or explained gracefully",
  searches4.length >= 2 || r4.text.length > 20,
  `searches: ${searches4.map((s: any) => s.query).join(" → ")}`
);

// ---- 5. Checkout up to the confirmation gate ----
console.log("\n— 5. Checkout → confirmation gate (no order placed) —");
const cart = [
  { productId: "GIFTSET00572", name: "Radiant Diya Saree Gift Box", price: 19000, quantity: 1 },
];
const r5 = await chat(
  [
    user(
      "Please checkout my cart. Recipient: Nimal Perera, phone 0771234567, address 5 Lake Road, city Kandy, deliver on 2026-06-20, sender Tharaka, no gift message needed.",
      "u5"
    ),
  ],
  cart
);
check("validated the city", r5.tools.includes("listDeliveryCities"), r5.tools.join(","));
check("checked the delivery date", r5.tools.includes("checkDelivery"));
check("raised the confirmation gate", r5.tools.includes("requestOrderConfirmation"));
check("did NOT call createOrder without a click", !r5.tools.includes("createOrder"));
const summary = (r5.toolInputs.requestOrderConfirmation ?? [])[0];
if (summary) {
  check("summary has the cart item", summary.items?.[0]?.productId?.toUpperCase() === "GIFTSET00572");
  check("summary city is canonical Kandy", summary.delivery?.city === "Kandy", summary.delivery?.city);
  check("summary carries the delivery fee", typeof summary.deliveryFee === "number", String(summary.deliveryFee));
}

// ---- 6. Input cap ----
console.log("\n— 6. Abuse guard —");
const long = "x".repeat(3000);
const r6status = await fetch(`${BASE}/api/chat`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ messages: [user(long, "u6")] }),
}).then((r) => r.status);
check("3000-char message rejected with 413", r6status === 413, `HTTP ${r6status}`);

console.log(`\n${"=".repeat(40)}\n${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
