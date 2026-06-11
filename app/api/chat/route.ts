import { streamText, convertToModelMessages, stepCountIs } from "ai";
import { pickModel } from "@/lib/agent/model";
import { malliTools } from "@/lib/agent/tools";
import {
  clientTools,
  confirmationTool,
  tryOnTool,
} from "@/lib/agent/client-tools";
import { buildSystem, type CartSnapshotLine } from "@/lib/agent/system";
import type { MalliUIMessage } from "@/types/messages";
import { rateLimit, clientIp } from "@/lib/ratelimit";
import { detectLocale } from "@/lib/i18n/detect";

export const maxDuration = 60;

const CHAT_LIMIT = 20; // messages per IP per 5 min
const MAX_INPUT_CHARS = 2_000;
const MAX_HISTORY = 40;

export async function POST(req: Request) {
  const ip = clientIp(req);
  if (!rateLimit(ip, "chat", CHAT_LIMIT, 5 * 60_000).allowed) {
    return Response.json(
      { error: "Hari hari, slow down a little! Try again in a few minutes 😅" },
      { status: 429 }
    );
  }

  let parsed: { messages: MalliUIMessage[]; cart?: CartSnapshotLine[] };
  try {
    parsed = await req.json();
  } catch {
    return Response.json({ error: "bad request" }, { status: 400 });
  }
  const { cart } = parsed;
  if (!Array.isArray(parsed.messages) || parsed.messages.length === 0) {
    return Response.json({ error: "bad request" }, { status: 400 });
  }
  // keep the agent loop bounded on marathon sessions
  const messages = parsed.messages.slice(-MAX_HISTORY);

  // Routing signals: last user text + an in-flight checkout
  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  const lastUserText =
    lastUser?.parts
      .filter((p) => p.type === "text")
      .map((p) => p.text)
      .join(" ") ?? "";
  if (lastUserText.length > MAX_INPUT_CHARS) {
    return Response.json(
      { error: "That message is a bit long — keep it under 2,000 characters." },
      { status: 413 }
    );
  }
  const checkoutPending = messages
    .slice(-4)
    .some((m) =>
      m.parts.some((p) => p.type === "tool-requestOrderConfirmation")
    );

  const result = streamText({
    model: pickModel({ lastUserText, checkoutPending }),
    system: buildSystem({
      cart: Array.isArray(cart) ? cart : [],
      locale: detectLocale(lastUserText),
    }),
    messages: await convertToModelMessages(messages),
    tools: { ...malliTools, ...clientTools, ...confirmationTool, ...tryOnTool },
    stopWhen: stepCountIs(8),
    maxOutputTokens: 1200,
    onError: ({ error }) => {
      console.error(JSON.stringify({ at: "chat", error: String(error) }));
    },
  });

  return result.toUIMessageStreamResponse();
}
