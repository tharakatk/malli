// Per-IP sliding-window rate limiter (in-memory, per serverless instance).
// Good enough for demo-scale abuse protection; Upstash slots in here if needed.

const windows = new Map<string, number[]>();

export function rateLimit(
  ip: string,
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const bucketKey = `${key}:${ip}`;
  const hits = (windows.get(bucketKey) ?? []).filter(
    (t) => now - t < windowMs
  );
  if (hits.length >= limit) {
    windows.set(bucketKey, hits);
    return { allowed: false, remaining: 0 };
  }
  hits.push(now);
  windows.set(bucketKey, hits);

  // periodic sweep so the map doesn't grow unbounded
  if (windows.size > 5_000) {
    for (const [k, v] of windows) {
      if (v.every((t) => now - t > windowMs)) windows.delete(k);
    }
  }
  return { allowed: true, remaining: limit - hits.length };
}

export function clientIp(req: Request): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "local"
  );
}
