# Malli මල්ලි — Kapruka Agent Challenge Submission

**Applicant:** Tharaka Thilanka Kulasinghe · **Applicant No:** ZTBKB
**Live demo:** https://malli-five.vercel.app
**Source:** https://github.com/tharakatk/malli

---

## What it is

**Malli** (මල්ලි — "little brother") is a full-screen, trilingual AI shopping
agent for Kapruka. He doesn't feel like a search box in a chat costume: he reads
the situation, has an opinion, and takes you from "I'm not sure" all the way to a
working pay link — chatting in **English, Sinhala, or Tanglish**, whichever you
use.

Built for the everyday shopper buying for themselves (electronics, groceries,
fashion, essentials) as the primary user, with gifting as one important mode.

---

## Try these in the demo

| Say this | What happens |
|---|---|
| "I need wireless headphones under Rs. 15,000" | Visual product carousel, opinionated pick — everyday self-shopping |
| "මට අම්මට උපන්දින තෑග්ගක් ඕනේ, රු. 5000ට අඩුවෙන්" | Replies in Sinhala, shows gift options |
| "machan, Kandy walata mona chocolates da ewanna puluwan?" | Tanglish reply + live delivery check |
| "I broke up with my girlfriend and need to send flowers" | Reads the situation, has a take, then shops |
| "show me sarees" → tap **Try it on** | Upload a photo (or make a virtual character) and see it fitted on you |
| Add a few items → "checkout" | Full guest checkout → real Kapruka pay link |
| "track my order VPAY827982BA" | Live order tracking — real delivery timeline, all the way to "Delivered" |

---

## Feature highlights (mapped to the rubric)

### Experience & polish
- Full-screen, immersive chat as the main surface — not a corner widget
- Time-aware greeting, animated hero, motion micro-interactions (card stagger,
  fly-to-cart, spring cart badge), warm coconut-cream / deep-tea themes
- Mobile-first: scroll-snap carousels, bottom-sheet cart, safe-area aware
- Smart auto-scroll that pauses when you scroll up to re-read

### Visual richness (generative UI)
Every tool result renders as a rich React component, never a wall of text:
- **Product carousels** with images, prices, stock badges, inline add-to-cart
- **Product detail** cards with image gallery + variant chips
- **Comparison tables** — side-by-side when you're torn between options
- **Delivery cards**, **order-summary cards**, **pay-link cards**, **tracking timelines**
- Skeleton loaders with persona captions while Malli works

### Personality
- A named character (Malli) with a consistent warm, witty, Sri-Lankan voice
- **Reads the situation** — reacts to life events (breakups, moving house, a sick
  amma) before shopping, and suggests what you didn't think of
- Culturally fluent: Avurudu, Poya days, local turns of phrase

### Usefulness
- **Search-first**: shows real options fast instead of interrogating you
- Resilient discovery: auto-retries with related terms when a search comes up empty
- Opinionated recommendations, not just lists

### End-to-end completeness
- Real guest checkout: cart → recipient → validated city → delivery-date check →
  gift message → **human-confirm gate** → Kapruka pay link (prices locked 60 min)
- Order tracking by order number

### Creativity — Virtual Try-On Studio
Upload a photo, or generate a reusable stylized **virtual character** once, then
see clothing/sarees/jewellery fitted on you with a **before/after slider** before
buying. Photos are processed in memory only — never stored.

---

## Bonus points (all attempted)

- ✅ **Sinhala** + ✅ **Tanglish** — full conversation, auto-detected & mirrored,
  with localized UI chrome (EN / සිං / Tanglish toggle)
- ✅ **Multi-item carts** — agent- and user-editable, persisted
- ✅ **Delivery-date handling** — city validation + date checks, Poya-day aware
  (e.g. Poson Poya couriers), graceful next-available-date fallback
- ✅ **Gift messaging** — proactively offered during checkout

---

## How it's built

- **Next.js 16** (App Router) + **Vercel AI SDK v5**, hosted on Vercel
- **Claude** (Haiku 4.5 for speed, Sonnet 4.6 for Sinhala/Tanglish & checkout)
- The **7 Kapruka MCP tools** hand-wrapped with curated descriptions, plus
  client-side tools for cart, the confirm-gate, and try-on
- **Gemini 2.5 Flash Image** for virtual try-on
- A **rate-limit survival layer** over the MCP (LRU cache → request coalescing →
  throttle → retry) so it stays smooth under judge load
- Architectural safety: `createOrder` can only fire after the customer physically
  clicks **Confirm** on the summary card — Malli can never place an order alone

---

Thank you for running this challenge — it was genuinely a joy to build. Happy to
walk through anything or take feedback.

— Tharaka
