import { createAnthropic, type AnthropicProvider } from "@ai-sdk/anthropic";
import { detectLocale } from "@/lib/i18n/detect";

export const HAIKU = "claude-haiku-4-5-20251001";
export const SONNET = "claude-sonnet-4-6";

let provider: AnthropicProvider | null = null;

/**
 * Auth priority:
 * 1. ANTHROPIC_API_KEY  — standard API key (use this in production/judging)
 * 2. CLAUDE_CODE_OAUTH_TOKEN — long-lived token from `claude setup-token`
 *    (subscription-billed; sent as `Authorization: Bearer` with the OAuth
 *    beta header instead of `x-api-key`)
 */
function getProvider(): AnthropicProvider {
  if (provider) return provider;

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (apiKey) {
    provider = createAnthropic({ apiKey });
    return provider;
  }

  const oauthToken = process.env.CLAUDE_CODE_OAUTH_TOKEN;
  if (oauthToken) {
    provider = createAnthropic({
      apiKey: "unused", // satisfies the provider; stripped from the request below
      headers: {
        authorization: `Bearer ${oauthToken}`,
        "anthropic-beta": "oauth-2025-04-20",
      },
      fetch: (async (input, init) => {
        // OAuth tokens are rejected when x-api-key is also present
        const headers = new Headers(init?.headers);
        headers.delete("x-api-key");
        return fetch(input, { ...init, headers });
      }) as typeof fetch,
    });
    return provider;
  }

  throw new Error(
    "No Anthropic credentials: set ANTHROPIC_API_KEY or CLAUDE_CODE_OAUTH_TOKEN (from `claude setup-token`) in .env.local"
  );
}

const CHECKOUT_INTENT =
  /\b(check\s?out|confirm|place (the |my )?order|order (it|now|eka)|deliver to|recipient|gift message)\b/i;

/**
 * Deterministic model routing — no extra LLM call:
 * - Sinhala script or Tanglish turns → Sonnet (conversational Sinhala quality
 *   is the rubric's biggest bonus; worth the per-turn cost)
 * - Checkout-intent turns → Sonnet (data collection must be precise)
 * - Everything else → Haiku (fast + cheap)
 */
export function pickModel({
  lastUserText = "",
  checkoutPending = false,
}: {
  lastUserText?: string;
  checkoutPending?: boolean;
} = {}) {
  // Setup tokens (subscription-billed) hit per-model quotas — Sonnet often
  // 429s while Haiku still works. In token mode, stay on Haiku throughout.
  if (!process.env.ANTHROPIC_API_KEY) return getProvider()(HAIKU);

  const locale = detectLocale(lastUserText);
  const useSonnet =
    locale !== "en" || checkoutPending || CHECKOUT_INTENT.test(lastUserText);
  return getProvider()(useSonnet ? SONNET : HAIKU);
}
