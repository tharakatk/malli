"use client";

import { useEffect, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import {
  DefaultChatTransport,
  lastAssistantMessageIsCompleteWithToolCalls,
} from "ai";
import { SendHorizonal } from "lucide-react";
import type { MalliUIMessage, MalliToolPart } from "@/types/messages";
import { useCartStore, cartCount } from "@/lib/cart/store";
import { useLocaleStore, useStrings } from "@/lib/i18n/locale-store";
import { useTryOnStore } from "@/lib/tryon/store";
import { ToolPart } from "./ToolPart";
import { LanguageToggle } from "./LanguageToggle";
import { CartButton, CartPanel } from "@/components/commerce/CartPanel";
import { TryOnSheet } from "@/components/tryon/TryOnSheet";

export function Chat() {
  const { messages, sendMessage, status, addToolResult } =
    useChat<MalliUIMessage>({
      transport: new DefaultChatTransport({
        api: "/api/chat",
        prepareSendMessagesRequest: ({ messages, id, body }) => ({
          body: {
            id,
            messages,
            cart: useCartStore.getState().lines.map((l) => ({
              productId: l.productId,
              name: l.name,
              price: l.price,
              quantity: l.quantity,
            })),
            ...body,
          },
        }),
      }),
      sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
      onFinish: ({ message }) => {
        // A successful order empties the cart
        const ordered = message.parts.some(
          (p) =>
            p.type === "tool-createOrder" &&
            p.state === "output-available" &&
            p.output.ok
        );
        if (ordered) useCartStore.getState().clear();
      },
      // requestOrderConfirmation is intentionally NOT handled here —
      // it stays pending until the user presses Confirm/Edit on the card.
      onToolCall: ({ toolCall }) => {
        const store = useCartStore.getState();
        if (toolCall.toolName === "addToCart") {
          const input = toolCall.input as {
            product: {
              id: string;
              name: string;
              price: number | null;
              currency: string;
              imageUrl: string | null;
            };
            quantity: number;
          };
          store.add(
            {
              productId: input.product.id,
              name: input.product.name,
              price: input.product.price,
              currency: input.product.currency ?? "LKR",
              imageUrl: input.product.imageUrl ?? null,
            },
            input.quantity ?? 1
          );
          addToolResult({
            tool: "addToCart",
            toolCallId: toolCall.toolCallId,
            output: {
              ok: true,
              cartCount: cartCount(useCartStore.getState().lines),
            },
          });
        } else if (toolCall.toolName === "offerTryOn") {
          const input = toolCall.input as {
            product: {
              id: string;
              name: string;
              price: number | null;
              imageUrl: string;
            };
          };
          useTryOnStore.getState().openFor(input.product);
          addToolResult({
            tool: "offerTryOn",
            toolCallId: toolCall.toolCallId,
            output: { ok: true, shown: true },
          });
        } else if (toolCall.toolName === "updateCartQuantity") {
          const input = toolCall.input as {
            productId: string;
            quantity: number;
          };
          store.setQuantity(input.productId, input.quantity);
          addToolResult({
            tool: "updateCartQuantity",
            toolCallId: toolCall.toolCallId,
            output: {
              ok: true,
              cartCount: cartCount(useCartStore.getState().lines),
            },
          });
        }
      },
    });

  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const busy = status === "submitted" || status === "streaming";
  const str = useStrings();
  const followMessage = useLocaleStore((s) => s.followMessage);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function send(text: string) {
    if (!text.trim()) return;
    followMessage(text); // UI chrome follows the user's language
    sendMessage({ text });
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    send(input);
    setInput("");
  }

  return (
    <div className="flex flex-col h-dvh max-w-3xl w-full mx-auto">
      <header className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
        <div>
          <h1 className="font-semibold">Malli මල්ලි</h1>
          <p className="text-xs text-zinc-500">{str.tagline}</p>
        </div>
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <CartButton />
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-6 space-y-4">
        {messages.length === 0 && (
          <div className="mt-16 text-center space-y-6">
            <div className="space-y-1">
              <p className="text-3xl">🛍️</p>
              <h2 className="text-xl font-semibold">{str.heroTitle}</h2>
              <p className="text-sm text-zinc-500">{str.heroSub}</p>
            </div>
            <div className="flex flex-wrap justify-center gap-2 max-w-md mx-auto">
              {str.starters.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="text-sm rounded-full border border-zinc-300 dark:border-zinc-700 px-4 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => (
          <div key={m.id} className="space-y-2">
            {m.parts.map((part, i) => {
              if (part.type === "text") {
                return part.text ? (
                  <div
                    key={i}
                    className={
                      m.role === "user"
                        ? "ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 px-4 py-2 whitespace-pre-wrap leading-relaxed"
                        : "mr-auto w-fit max-w-[85%] rounded-2xl rounded-bl-md bg-zinc-100 dark:bg-zinc-800 px-4 py-2 whitespace-pre-wrap leading-relaxed"
                    }
                  >
                    {part.text}
                  </div>
                ) : null;
              }
              if (part.type.startsWith("tool-")) {
                return (
                  <ToolPart
                    key={i}
                    part={part as MalliToolPart}
                    send={send}
                    respondToConfirmation={(toolCallId, confirmed) =>
                      addToolResult({
                        tool: "requestOrderConfirmation",
                        toolCallId,
                        output: { confirmed },
                      })
                    }
                  />
                );
              }
              return null;
            })}
          </div>
        ))}

        {status === "submitted" && (
          <p className="text-sm text-zinc-400 animate-pulse">{str.thinking}</p>
        )}
        <div ref={bottomRef} />
      </main>

      <form
        onSubmit={submit}
        className="p-4 border-t border-zinc-200 dark:border-zinc-800 flex gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={str.placeholder}
          className="flex-1 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent px-4 py-2.5 outline-none focus:border-zinc-500"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 px-4 disabled:opacity-40"
          aria-label="Send"
        >
          <SendHorizonal size={18} />
        </button>
      </form>

      <CartPanel onCheckout={() => send("I'd like to check out my cart")} />
      <TryOnSheet />
    </div>
  );
}
