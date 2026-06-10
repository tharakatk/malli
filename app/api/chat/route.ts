import {
  streamText,
  convertToModelMessages,
  stepCountIs,
  type UIMessage,
} from "ai";
import { pickModel } from "@/lib/agent/model";
import { malliTools } from "@/lib/agent/tools";
import { buildSystem } from "@/lib/agent/system";

export const maxDuration = 60;

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const result = streamText({
    model: pickModel(),
    system: buildSystem(),
    messages: await convertToModelMessages(messages),
    tools: malliTools,
    stopWhen: stepCountIs(8),
    maxOutputTokens: 1200,
    onError: ({ error }) => {
      console.error(JSON.stringify({ at: "chat", error: String(error) }));
    },
  });

  return result.toUIMessageStreamResponse();
}
