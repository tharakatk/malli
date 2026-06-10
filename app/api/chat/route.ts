import { streamText, convertToModelMessages, type UIMessage } from "ai";
import { pickModel } from "@/lib/agent/model";

export const maxDuration = 60;

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const result = streamText({
    model: pickModel(),
    system:
      "You are Malli (මල්ලි), Kapruka's warm and witty shopping buddy. " +
      "Reply in the same language the user writes in — English, Sinhala, or Tanglish. " +
      "(Shopping tools are coming soon; for now just chat.)",
    messages: await convertToModelMessages(messages),
    maxOutputTokens: 1200,
  });

  return result.toUIMessageStreamResponse();
}
