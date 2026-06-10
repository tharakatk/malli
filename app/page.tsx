"use client";

import { useState } from "react";
import { useChat } from "@ai-sdk/react";

export default function Home() {
  const { messages, sendMessage, status } = useChat();
  const [input, setInput] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || status !== "ready") return;
    sendMessage({ text });
    setInput("");
  }

  return (
    <div className="flex flex-col flex-1 h-dvh max-w-3xl w-full mx-auto">
      <header className="px-4 py-3 border-b border-zinc-200">
        <h1 className="font-semibold">Malli මල්ලි</h1>
        <p className="text-sm text-zinc-500">Mokadda hoyanne? Let&apos;s find it.</p>
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-6 space-y-4">
        {messages.length === 0 && (
          <p className="text-zinc-400 text-center mt-20">
            Say hi — in English, සිංහල, or Tanglish!
          </p>
        )}
        {messages.map((m) => (
          <div
            key={m.id}
            className={
              m.role === "user"
                ? "ml-auto max-w-[80%] rounded-2xl bg-zinc-900 text-white px-4 py-2"
                : "mr-auto max-w-[80%] rounded-2xl bg-zinc-100 px-4 py-2"
            }
          >
            {m.parts.map((part, i) => {
              if (part.type === "text") return <span key={i}>{part.text}</span>;
              if (part.type.startsWith("tool-"))
                return (
                  <div key={i} className="text-xs italic text-zinc-400">
                    {part.type.replace("tool-", "🔧 ")}…
                  </div>
                );
              return null;
            })}
          </div>
        ))}
      </main>

      <form onSubmit={submit} className="p-4 border-t border-zinc-200 flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="මොකද්ද ඕනේ? What are you looking for?"
          className="flex-1 rounded-xl border border-zinc-300 px-4 py-2 outline-none focus:border-zinc-500"
        />
        <button
          type="submit"
          disabled={status !== "ready"}
          className="rounded-xl bg-zinc-900 text-white px-5 py-2 disabled:opacity-40"
        >
          Send
        </button>
      </form>
    </div>
  );
}
