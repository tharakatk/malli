"use client";

// The human-in-the-loop gate: rendered when Malli calls requestOrderConfirmation.
// The tool result resolves only when the customer presses a button —
// the model cannot place an order without a real click.

import { z } from "zod";
import { CheckCircle2, PencilLine, Gift, MapPin, Phone, CalendarDays } from "lucide-react";
import { formatLKR } from "@/lib/cart/store";
import { useStrings } from "@/lib/i18n/locale-store";
import type { orderSummarySchema } from "@/lib/agent/client-tools";

type OrderSummary = z.infer<typeof orderSummarySchema>;

export function CheckoutSummary({
  summary,
  resolved,
  confirmed,
  onRespond,
}: {
  summary: OrderSummary;
  resolved: boolean;
  confirmed?: boolean;
  onRespond: (confirmed: boolean) => void;
}) {
  const str = useStrings();
  const itemsTotal = summary.items.reduce(
    (sum, i) => sum + (i.price ?? 0) * i.quantity,
    0
  );
  const grandTotal = itemsTotal + (summary.deliveryFee ?? 0);

  return (
    <div className="rounded-2xl border-2 border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-4 max-w-md lg:max-w-lg space-y-3">
      <h3 className="font-semibold">Order summary</h3>

      <ul className="space-y-1.5">
        {summary.items.map((i) => (
          <li key={i.productId} className="flex justify-between text-sm gap-3">
            <span className="flex-1">
              {i.name} {i.quantity > 1 && `× ${i.quantity}`}
              {i.icingText && (
                <span className="block text-xs text-zinc-500">
                  🎂 “{i.icingText}”
                </span>
              )}
            </span>
            <span className="font-medium shrink-0">
              {formatLKR((i.price ?? 0) * i.quantity)}
            </span>
          </li>
        ))}
        <li className="flex justify-between text-sm text-zinc-500">
          <span>Delivery</span>
          <span>{summary.deliveryFee !== null ? formatLKR(summary.deliveryFee) : "TBC"}</span>
        </li>
        <li className="flex justify-between font-semibold border-t border-zinc-200 dark:border-zinc-800 pt-1.5">
          <span>Total</span>
          <span>{formatLKR(grandTotal)}</span>
        </li>
      </ul>

      <div className="text-sm space-y-1 text-zinc-600 dark:text-zinc-400">
        <p className="flex items-center gap-1.5">
          <Phone size={13} /> {summary.recipient.name} · {summary.recipient.phone}
        </p>
        <p className="flex items-center gap-1.5">
          <MapPin size={13} /> {summary.delivery.address}, {summary.delivery.city}
        </p>
        <p className="flex items-center gap-1.5">
          <CalendarDays size={13} /> {summary.delivery.date}
        </p>
        {summary.giftMessage && (
          <p className="flex items-start gap-1.5">
            <Gift size={13} className="mt-0.5 shrink-0" />
            <span className="italic">“{summary.giftMessage}”</span>
          </p>
        )}
        <p className="text-xs">
          From: {summary.sender.anonymous ? "Anonymous" : summary.sender.name}
        </p>
      </div>

      {resolved ? (
        <p
          className={`text-sm font-medium flex items-center gap-1.5 ${
            confirmed ? "text-emerald-600" : "text-zinc-500"
          }`}
        >
          {confirmed ? (
            <>
              <CheckCircle2 size={15} /> {str.confirmed}
            </>
          ) : (
            <>
              <PencilLine size={15} /> {str.changesRequested}
            </>
          )}
        </p>
      ) : (
        <div className="flex gap-2 pt-1">
          <button
            onClick={() => onRespond(true)}
            className="flex-1 rounded-xl bg-brand text-white font-medium py-2.5 text-sm transition-transform active:scale-95"
          >
            {str.confirmBtn}
          </button>
          <button
            onClick={() => onRespond(false)}
            className="rounded-xl border border-zinc-300 dark:border-zinc-700 px-4 text-sm"
          >
            {str.editBtn}
          </button>
        </div>
      )}
    </div>
  );
}
