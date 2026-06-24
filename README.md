# Malli මල්ලි — your Kapruka shopping buddy

An AI shopping agent for [Kapruka.com](https://www.kapruka.com), built for the
**Kapruka Agent Challenge 2026**. Malli is the helpful younger brother everyone
sends to the shop: warm, witty, trilingual, and he closes the deal — from
"I don't know what to get my amma" all the way to a working pay link.

## What makes it special

- **Trilingual conversation** — English, සිංහල, or Tanglish, auto-detected and
  mirrored, with localized UI chrome (EN/සිං/Tanglish toggle)
- **Virtual Try-On Studio** — upload a photo (or generate a reusable virtual
  character) and see sarees, shirts & jewellery fitted on you via Gemini image
  editing, with a before/after slider. Photos never stored.
- **Generative UI** — products stream in as carousels, comparison tables,
  delivery cards, order timelines — never walls of text
- **True end-to-end checkout** — validated cities, delivery-date checks with
  Poya-day awareness, gift messages, and a human-confirm gate before any real
  order is placed (guest checkout pay link, prices locked 60 min)
- **Occasion engine** — knows the 2026 Avurudu/Poya/holiday calendar and the
  courier realities around them
- **Rate-limit survival layer** — Kapruka's MCP allows 60 req/min per (shared!)
  IP; Malli caches, coalesces, throttles and retries so it stays smooth under
  judge load

## Stack

Next.js 16 (App Router) · Vercel AI SDK v5 · Claude (Haiku 4.5 default, Sonnet
4.6 for Sinhala/Tanglish/checkout turns) · official MCP SDK over streamable
HTTP · Gemini 2.5 Flash Image · zustand · Tailwind v4 · motion

## Setup

```bash
npm install
cp .env.example .env.local   # then fill in:
#   ANTHROPIC_API_KEY   (or CLAUDE_CODE_OAUTH_TOKEN from `claude setup-token`)
#   GOOGLE_API_KEY      (image generation needs a billing-enabled key)
npm run dev                  # http://localhost:3000
```

## Scripts

| Script | What it does |
|---|---|
| `npx tsx scripts/test-pipeline.mts` | 11-check live integration test of the Kapruka pipeline (cache, coalescing, parsers) |
| `npx tsx scripts/test-detect.mts` | Language-detector unit tests |
| `npx tsx scripts/test-checkout.mts` | Full checkout chain — ⚠️ places ONE real unpaid test order |
| `npx tsx scripts/test-tryon.mts [photo]` | Direct Gemini try-on diagnostic, saves result image |
| `node scripts/probe-mcp.mjs` | Dump live MCP payload samples |

## Architecture (60 seconds)

```
app/api/chat/route.ts      streamText agent loop, stepCountIs(8), model routing
lib/agent/tools.ts         8 server tools (7 Kapruka MCP + compareProducts)
lib/agent/client-tools.ts  client tools: cart mutations, confirm gate, try-on
lib/kapruka/client.ts      LRU cache → coalesce → 45/min throttle → retry → MCP
lib/kapruka/shapes.ts      tolerant parsers (entity cleanup, string payloads)
components/chat/ToolPart   typed tool-part → rich component switchboard
app/api/tryon/route.ts     Gemini try-on/avatar, photos in-memory only
```

Key invariants:
- `createOrder` can only fire after the customer physically clicks **Confirm**
  on the order-summary card (`requestOrderConfirmation` client tool)
- Delivery cities are always validated against `listDeliveryCities`; dates
  always pass `checkDelivery` first
- The client cart (zustand, localStorage) is the source of truth; a snapshot
  rides along with every chat request

## Manual test matrix (pre-submission)

Run each in **EN, සිංහල, and Tanglish**, on desktop + a real phone:

1. Discovery: "birthday gift for my mother under Rs. 5,000" → carousel, opinionated guidance
2. Zero-hit search: "flowers" → Malli silently retries related terms
3. Comparison: "which of those two should I get?" → side-by-side table + verdict
4. Cart both ways: card Add button AND "add the first one to my cart"
5. Try-on: "show me sarees" → offer → upload → slider → add to cart
6. Avatar: create character, reload page, reuse it
7. Checkout: full checklist → sloppy city spelling → date on Poson Poya (Jun 29)
   → gift message → Edit first, then Confirm → pay link opens
8. Tracking: "track my order VIMP34456CB2" (expect not-found handled gracefully)
9. Abuse: paste a 3,000-char message (413), spam 21 messages in 5 min (429)
10. `GET /api/health` → `{ ok: true }`

## Deployment

Live at **https://malli-five.vercel.app**. Vercel: import the repo, set the
three env vars, deploy. Point an external pinger (UptimeRobot et al., 5-min
interval) at `/api/health` to keep the instance warm and caches primed.
