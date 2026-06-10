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

export const maxDuration = 60;

export async function POST(req: Request) {
  const {
    messages,
    cart,
  }: { messages: MalliUIMessage[]; cart?: CartSnapshotLine[] } =
    await req.json();

  // Routing signals: last user text + an in-flight checkout
  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  const lastUserText =
    lastUser?.parts
      .filter((p) => p.type === "text")
      .map((p) => p.text)
      .join(" ") ?? "";
  const checkoutPending = messages
    .slice(-4)
    .some((m) =>
      m.parts.some((p) => p.type === "tool-requestOrderConfirmation")
    );

  const result = streamText({
    model: pickModel({ lastUserText, checkoutPending }),
    system: buildSystem({ cart: Array.isArray(cart) ? cart : [] }),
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
