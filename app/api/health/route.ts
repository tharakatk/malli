// Keep-warm + readiness probe. An external pinger (e.g. UptimeRobot, every
// 5 min) hits this to keep the serverless instance warm and the categories
// cache primed before a judge ever arrives.

import { callKaprukaTool } from "@/lib/kapruka/client";

export const maxDuration = 30;

export async function GET() {
  const checks: Record<string, boolean | string> = {
    anthropic: Boolean(
      process.env.ANTHROPIC_API_KEY || process.env.CLAUDE_CODE_OAUTH_TOKEN
    ),
    tryon: Boolean(process.env.GOOGLE_API_KEY),
  };

  try {
    // 24h-cached — costs at most one MCP call per instance per day
    const text = await callKaprukaTool("kapruka_list_categories", { depth: 1 });
    checks.kaprukaMcp = text.length > 0;
  } catch {
    checks.kaprukaMcp = false;
  }

  const ok = checks.anthropic === true && checks.kaprukaMcp === true;
  return Response.json(
    { ok, checks, at: new Date().toISOString() },
    { status: ok ? 200 : 503 }
  );
}
