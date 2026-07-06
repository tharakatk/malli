"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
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
import { upcomingOccasion } from "@/lib/occasions";

function heroGreeting(str: ReturnType<typeof useStrings>): string {
  const hour = Number(
    new Date().toLocaleString("en-US", {
      hour: "numeric",
      hour12: false,
      timeZone: "Asia/Colombo",
    })
  );
  if (hour < 12) return str.greetingMorning;
  if (hour < 18) return str.greetingAfternoon;
  return str.greetingEvening;
}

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
  const mainRef = useRef<HTMLElement>(null);
  const stickToBottom = useRef(true);
  const busy = status === "submitted" || status === "streaming";
  const str = useStrings();
  const locale = useLocaleStore((s) => s.locale);
  const followMessage = useLocaleStore((s) => s.followMessage);
  const occasion = upcomingOccasion(new Date());

  // Auto-scroll only while the user is near the bottom — scrolling up to
  // re-read pauses it; scrolling back down resumes it.
  const onScroll = useCallback(() => {
    const el = mainRef.current;
    if (!el) return;
    stickToBottom.current =
      el.scrollHeight - el.scrollTop - el.clientHeight < 120;
  }, []);

  useEffect(() => {
    if (stickToBottom.current)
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
    <div className="flex flex-col h-dvh w-full max-w-3xl lg:max-w-5xl xl:max-w-7xl mx-auto">
      <header className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
        <div>
          <h1 className="font-bold text-brand dark:text-brand-soft">
            malli <span className="text-accent">මල්ලි</span>
          </h1>
          <p className="text-xs text-zinc-500">{str.tagline}</p>
        </div>
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <CartButton />
        </div>
      </header>

      <main
        ref={mainRef}
        onScroll={onScroll}
        className="flex-1 overflow-y-auto px-4 lg:px-8 py-6 space-y-4"
      >
        {messages.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mt-14 text-center space-y-6"
          >
            <div className="space-y-2">
              <motion.p
                className="text-4xl"
                animate={{ y: [0, -6, 0] }}
                transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
              >
                🛍️
              </motion.p>
              <h2 className="text-2xl font-semibold">{str.heroTitle}</h2>
              {/* the Kapruka smile */}
              <div className="mx-auto w-10 h-3 border-b-4 border-accent rounded-b-full" />
              <p className="text-sm text-zinc-500 pt-1">{heroGreeting(str)}</p>
              <p className="text-sm text-zinc-400">{str.heroSub}</p>
            </div>
            {occasion && (
              <button
                onClick={() =>
                  send(
                    locale === "si"
                      ? `${occasion.name.si}ට තෑගි මොනවද තියෙන්නේ?`
                      : locale === "ta"
                        ? `${occasion.name.ta} ekata gift ideas mokadda?`
                        : `Gift ideas for ${occasion.name.en}?`
                  )
                }
                className="inline-flex items-center gap-2 rounded-full border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 px-4 py-2 text-sm text-amber-800 dark:text-amber-300"
              >
                {occasion.emoji} {str.occasionPrefix}{" "}
                <strong>{occasion.name[locale]}</strong> ·{" "}
                {occasion.daysAway === 0
                  ? "today!"
                  : `${occasion.daysAway}d`}
              </button>
            )}
            <div className="flex flex-wrap justify-center gap-2 max-w-md lg:max-w-2xl mx-auto">
              {str.starters.map((s, i) => {
                // "✨"-prefixed chips are signature features — brand highlight
                const highlight = s.startsWith("✨");
                return (
                  <motion.button
                    key={s}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 + i * 0.07 }}
                    onClick={() => send(s)}
                    className={
                      highlight
                        ? "text-sm rounded-full border-2 border-brand bg-brand/5 dark:bg-brand/20 text-brand dark:text-brand-soft font-medium px-4 py-2 hover:bg-brand/10 dark:hover:bg-brand/30 transition-colors shadow-[0_0_12px_rgba(249,219,9,0.25)]"
                        : "text-sm rounded-full border border-zinc-300 dark:border-zinc-700 px-4 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                    }
                  >
                    {s}
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        )}

        {messages.map((m) => (
          <motion.div
            key={m.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="space-y-2"
          >
            {m.parts.map((part, i) => {
              if (part.type === "text") {
                return part.text ? (
                  <div
                    key={i}
                    className={
                      m.role === "user"
                        ? "ml-auto w-fit max-w-[80%] lg:max-w-xl rounded-2xl rounded-br-md bg-brand text-white px-4 py-2 whitespace-pre-wrap leading-relaxed"
                        : "mr-auto w-fit max-w-[85%] lg:max-w-2xl rounded-2xl rounded-bl-md bg-zinc-100 dark:bg-zinc-800 px-4 py-2 whitespace-pre-wrap leading-relaxed"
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
          </motion.div>
        ))}

        {status === "submitted" && (
          <p className="text-sm text-zinc-400 animate-pulse">{str.thinking}</p>
        )}
        <div ref={bottomRef} />
      </main>

      <form
        onSubmit={submit}
        className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-zinc-200 dark:border-zinc-800"
      >
        <div className="flex gap-2 w-full max-w-3xl mx-auto">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={str.placeholder}
            className="flex-1 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent px-4 py-2.5 outline-none focus:border-brand-soft"
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="rounded-xl bg-brand text-white px-4 disabled:opacity-40"
            aria-label="Send"
          >
            <SendHorizonal size={18} />
          </button>
        </div>
      </form>

      <CartPanel onCheckout={() => send("I'd like to check out my cart")} />
      <TryOnSheet />
    </div>
  );
}
