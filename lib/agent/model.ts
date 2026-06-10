import { anthropic } from "@ai-sdk/anthropic";

export const HAIKU = "claude-haiku-4-5-20251001";
export const SONNET = "claude-sonnet-4-6";

// Phase 4 will add routing: Sonnet for Sinhala/Tanglish turns and checkout turns.
export function pickModel() {
  return anthropic(HAIKU);
}
