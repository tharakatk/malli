import { createAnthropic, type AnthropicProvider } from "@ai-sdk/anthropic";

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

// Phase 4 will add routing: Sonnet for Sinhala/Tanglish turns and checkout turns.
export function pickModel() {
  return getProvider()(HAIKU);
}
