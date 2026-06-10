import { streamText, convertToModelMessages, stepCountIs } from "ai";
import { pickModel } from "@/lib/agent/model";
import { malliTools } from "@/lib/agent/tools";
import { clientTools, confirmationTool } from "@/lib/agent/client-tools";
import { buildSystem, type CartSnapshotLine } from "@/lib/agent/system";
import type { MalliUIMessage } from "@/types/messages";

export const maxDuration = 60;

export async function POST(req: Request) {
  const {
    messages,
    cart,
  }: { messages: MalliUIMessage[]; cart?: CartSnapshotLine[] } =
    await req.json();

  const result = streamText({
    model: pickModel(),
    system: buildSystem({ cart: Array.isArray(cart) ? cart : [] }),
    messages: await convertToModelMessages(messages),
    tools: { ...malliTools, ...clientTools, ...confirmationTool },
    stopWhen: stepCountIs(8),
    maxOutputTokens: 1200,
    onError: ({ error }) => {
      console.error(JSON.stringify({ at: "chat", error: String(error) }));
    },
  });

  return result.toUIMessageStreamResponse();
}
