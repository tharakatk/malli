// callKaprukaTool(): cache → in-flight coalescing → soft throttle → retry → MCP.
// Kapruka's free tier allows 60 req/min per client IP — and Vercel egress IPs
// are SHARED, so we throttle ourselves to ~45/min and cache aggressively.

import { LRUCache } from "lru-cache";
import { getMcp, resetMcp } from "./mcp";

const MIN = 60_000;
const TTL: Record<string, number> = {
  kapruka_list_categories: 24 * 60 * MIN,
  kapruka_list_delivery_cities: 24 * 60 * MIN,
  kapruka_get_product: 30 * MIN,
  kapruka_search_products: 10 * MIN,
  kapruka_check_delivery: 5 * MIN,
  // Short cache on tracking: keeps repeat demo taps instant and dodges the
  // shared-IP rate limit, while staying fresh enough for real orders.
  kapruka_track_order: 1 * MIN,
  // create_order: never cached
};

const cache = new LRUCache<string, string>({ max: 500 });
const inflight = new Map<string, Promise<string>>();

// Token bucket: 45 tokens/min, burst up to 15.
const RATE = 45 / MIN;
const BURST = 15;
let tokens = BURST;
let lastRefill = Date.now();

async function takeToken(): Promise<void> {
  for (;;) {
    const now = Date.now();
    tokens = Math.min(BURST, tokens + (now - lastRefill) * RATE);
    lastRefill = now;
    if (tokens >= 1) {
      tokens -= 1;
      return;
    }
    await new Promise((r) => setTimeout(r, Math.ceil((1 - tokens) / RATE)));
  }
}

export class KaprukaToolError extends Error {
  constructor(
    message: string,
    public readonly rateLimited = false
  ) {
    super(message);
    this.name = "KaprukaToolError";
  }
}

function stableKey(name: string, params: Record<string, unknown>): string {
  const sorted = Object.keys(params)
    .sort()
    .filter((k) => params[k] !== undefined)
    .map((k) => `${k}=${JSON.stringify(params[k])}`);
  return `${name}?${sorted.join("&")}`;
}

async function callWire(
  name: string,
  params: Record<string, unknown>
): Promise<string> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= 2; attempt++) {
    if (attempt > 0) {
      await new Promise((r) => setTimeout(r, attempt === 1 ? 500 : 1500));
    }
    await takeToken();
    try {
      const mcp = await getMcp();
      const res = await mcp.callTool({
        name,
        arguments: { params: { ...params, response_format: "json" } },
      });
      const text =
        (res.content as Array<{ type: string; text?: string }> | undefined)
          ?.filter((c) => c.type === "text")
          .map((c) => c.text ?? "")
          .join("\n") ?? "";
      if (res.isError) {
        const rateLimited = /rate.?limit|429|too many/i.test(text);
        // Tool-level validation errors won't improve on retry — surface now.
        if (!rateLimited) throw new KaprukaToolError(text);
        lastError = new KaprukaToolError(text, true);
        continue;
      }
      return text;
    } catch (e) {
      if (e instanceof KaprukaToolError && !e.rateLimited) throw e;
      lastError = e;
      resetMcp(); // transport errors: force a fresh connection next attempt
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new KaprukaToolError(String(lastError), true);
}

/** Returns the raw JSON-as-string payload; callers parse via lib/kapruka/shapes. */
export async function callKaprukaTool(
  name: string,
  params: Record<string, unknown>
): Promise<string> {
  const ttl = TTL[name];
  const key = stableKey(name, params);

  if (ttl) {
    const hit = cache.get(key);
    if (hit !== undefined) return hit;
  }

  const existing = inflight.get(key);
  if (existing) return existing;

  const promise = callWire(name, params)
    .then((text) => {
      if (ttl) cache.set(key, text, { ttl });
      return text;
    })
    .finally(() => inflight.delete(key));

  inflight.set(key, promise);
  return promise;
}
