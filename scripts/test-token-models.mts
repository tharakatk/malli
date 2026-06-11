// Which models does the CLAUDE_CODE_OAUTH_TOKEN actually have access to?
// Run: npx tsx scripts/test-token-models.mts
import { readFileSync } from "node:fs";

for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
}
const token = process.env.CLAUDE_CODE_OAUTH_TOKEN;
if (!token) throw new Error("no token in .env");

for (const model of ["claude-haiku-4-5-20251001", "claude-sonnet-4-6"]) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "anthropic-version": "2023-06-01",
      "anthropic-beta": "oauth-2025-04-20",
      authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      model,
      max_tokens: 10,
      messages: [{ role: "user", content: "Say OK" }],
    }),
  });
  const body = await res.text();
  console.log(`${model}: HTTP ${res.status} ${res.ok ? "OK" : "- " + body.slice(0, 180)}`);
}
