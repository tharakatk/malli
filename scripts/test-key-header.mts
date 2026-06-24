// Does the oat token authenticate via x-api-key (the ANTHROPIC_API_KEY path)?
import { readFileSync } from "node:fs";
for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
}
const token = process.env.CLAUDE_CODE_OAUTH_TOKEN!;
for (const model of ["claude-haiku-4-5-20251001", "claude-sonnet-4-6"]) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "anthropic-version": "2023-06-01",
      "x-api-key": token,
    },
    body: JSON.stringify({
      model,
      max_tokens: 10,
      messages: [{ role: "user", content: "Say OK" }],
    }),
  });
  console.log(`x-api-key + ${model}: HTTP ${res.status} ${res.ok ? "OK" : (await res.text()).slice(0, 120)}`);
}
