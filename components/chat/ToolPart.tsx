"use client";

// The generative-UI switchboard: typed tool parts → rich components.
// input-streaming/available → skeleton; output-available → component;
// output-error / {ok:false} → ErrorCard with a retry chip.

import { CheckCircle2, XCircle, ExternalLink, RefreshCw, Truck, PackageCheck, Sparkles } from "lucide-react";
import type { MalliToolPart } from "@/types/messages";
import type { ProductLite } from "@/lib/kapruka/types";
import { ProductCarousel } from "@/components/commerce/ProductCarousel";
import { CheckoutSummary } from "@/components/commerce/CheckoutSummary";
import { ProductDetail } from "@/components/commerce/ProductDetail";
import { CategoryChips } from "@/components/commerce/CategoryChips";
import { ComparisonTable } from "@/components/commerce/ComparisonTable";
import { SkeletonCarousel, SkeletonLine } from "@/components/commerce/skeletons";
import { formatLKR } from "@/lib/cart/store";
import { useStrings } from "@/lib/i18n/locale-store";
import { useTryOnStore } from "@/lib/tryon/store";

function ErrorCard({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  const str = useStrings();
  return (
    <div className="rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 max-w-sm flex items-center gap-2 text-sm">
      <XCircle size={15} className="text-amber-600 shrink-0" />
      <span className="flex-1 text-amber-800 dark:text-amber-300">{message}</span>
      <button
        onClick={onRetry}
        className="inline-flex items-center gap-1 text-xs font-medium rounded-lg border border-amber-400 px-2 py-1"
      >
        <RefreshCw size={11} /> {str.retry}
      </button>
    </div>
  );
}

export function ToolPart({
  part,
  send,
  respondToConfirmation,
}: {
  part: MalliToolPart;
  send: (text: string) => void;
  respondToConfirmation: (toolCallId: string, confirmed: boolean) => void;
}) {
  const str = useStrings();
  const loading =
    part.state === "input-streaming" || part.state === "input-available";

  if (part.state === "output-error") {
    return (
      <ErrorCard
        message={str.errBusy}
        onRetry={() => send("Try that again, please")}
      />
    );
  }

  switch (part.type) {
    case "tool-searchProducts": {
      if (loading) return <SkeletonCarousel caption={str.searching} />;
      const out = part.output;
      if (!out.ok)
        return (
          <ErrorCard message={friendly(out.reason)} onRetry={() => send("Try that search again")} />
        );
      if (out.products.length === 0) return null; // model follows up with a retry
      return (
        <ProductCarousel
          products={out.products as ProductLite[]}
          onAskDetails={(p) => send(`Tell me more about ${p.name} (id: ${p.id})`)}
        />
      );
    }

    case "tool-getProduct": {
      if (loading) return <SkeletonLine caption={str.gettingDetails} />;
      const out = part.output;
      if (!out.ok)
        return (
          <ErrorCard message={friendly(out.reason)} onRetry={() => send("Try fetching that product again")} />
        );
      return <ProductDetail product={out.product} />;
    }

    case "tool-compareProducts": {
      if (loading) return <SkeletonCarousel caption={str.gettingDetails} />;
      const out = part.output;
      if (!out.ok)
        return (
          <ErrorCard message={friendly(out.reason)} onRetry={() => send("Try that comparison again")} />
        );
      return <ComparisonTable products={out.products} />;
    }

    case "tool-listCategories": {
      if (loading) return <SkeletonLine caption={str.searching} />;
      const out = part.output;
      if (!out.ok) return null;
      return (
        <CategoryChips
          categories={out.categories}
          onPick={(name) => send(`Show me ${name}`)}
        />
      );
    }

    case "tool-listDeliveryCities": {
      if (loading) return <SkeletonLine caption={str.checkingDelivery} />;
      const out = part.output;
      if (!out.ok || out.cities.length === 0) return null;
      return (
        <div className="flex flex-wrap gap-1.5">
          {out.cities.slice(0, 8).map((c) => (
            <button
              key={c.name}
              onClick={() => send(`Deliver to ${c.name}`)}
              className="text-xs rounded-full border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              📍 {c.name}
            </button>
          ))}
        </div>
      );
    }

    case "tool-checkDelivery": {
      if (loading) return <SkeletonLine caption={str.checkingDelivery} />;
      const out = part.output;
      if (!out.ok)
        return (
          <ErrorCard message={friendly(out.reason)} onRetry={() => send("Check that delivery again")} />
        );
      const c = out.check;
      return (
        <div
          className={`rounded-xl border px-3 py-2.5 max-w-sm text-sm flex items-start gap-2 ${
            c.available
              ? "border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40"
              : "border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40"
          }`}
        >
          <Truck size={16} className={`shrink-0 mt-0.5 ${c.available ? "text-emerald-600" : "text-amber-600"}`} />
          <div>
            <p className="font-medium">
              {c.available
                ? `${c.city} · ${c.checkedDate} ✓`
                : `${c.city} · ${c.checkedDate} — not available`}
            </p>
            <p className="text-zinc-600 dark:text-zinc-400">
              {c.available
                ? `Delivery ${formatLKR(c.rate)} (flat, per order)`
                : c.nextAvailableDate
                  ? `Next available: ${c.nextAvailableDate}`
                  : (c.reason ?? "Try another date")}
            </p>
            {c.perishableWarning && (
              <p className="text-xs text-amber-700 dark:text-amber-400 mt-1">
                ⚠️ {c.perishableWarning}
              </p>
            )}
          </div>
        </div>
      );
    }

    case "tool-createOrder": {
      if (loading) return <SkeletonLine caption={str.placingOrder} />;
      const out = part.output;
      if (!out.ok)
        return (
          <ErrorCard message={friendly(out.reason)} onRetry={() => send("Something went wrong — can you re-check my order?")} />
        );
      const o = out.order;
      return (
        <div className="rounded-2xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-4 max-w-sm space-y-2">
          <p className="font-semibold flex items-center gap-1.5">
            <CheckCircle2 size={16} className="text-emerald-600" />{" "}
            {str.orderReady} — {o.orderRef}
          </p>
          {o.grandTotal !== null && (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Total {formatLKR(o.grandTotal)}{" "}
              {o.deliveryFee !== null && `(incl. ${formatLKR(o.deliveryFee)} delivery)`}
            </p>
          )}
          <a
            href={o.checkoutUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-white font-medium py-2.5 text-sm"
          >
            {str.payBtn} <ExternalLink size={14} />
          </a>
          <p className="text-xs text-zinc-500">{str.priceLock}</p>
        </div>
      );
    }

    case "tool-trackOrder": {
      if (loading) return <SkeletonLine caption={str.trackingOrder} />;
      const out = part.output;
      if (!out.ok)
        return (
          <ErrorCard message="Couldn't find that order number." onRetry={() => send("Let me re-check that order number")} />
        );
      const t = out.tracking;
      const delivered = /deliver/i.test(t.status);
      return (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 max-w-sm space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="font-semibold flex items-center gap-1.5">
              <PackageCheck size={16} /> {t.orderNumber}
            </p>
            <span
              className={`text-xs font-medium rounded-full px-2.5 py-0.5 ${
                delivered
                  ? "bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300"
                  : "bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300"
              }`}
            >
              {t.statusDisplay}
            </span>
          </div>
          {(t.deliveryDate || t.amount) && (
            <div className="flex gap-4 text-xs text-zinc-500">
              {t.deliveryDate && <span>🚚 {t.deliveryDate}</span>}
              {t.amount && <span>💰 {t.amount}</span>}
            </div>
          )}
          <ol className="space-y-2 relative border-l border-zinc-200 dark:border-zinc-800 ml-1.5 pl-4">
            {t.progress.map((p, i) => {
              const last = i === t.progress.length - 1;
              return (
                <li key={i} className="text-sm relative">
                  <span
                    className={`absolute -left-[1.32rem] top-1 w-2.5 h-2.5 rounded-full ${
                      last ? "bg-emerald-500 ring-2 ring-emerald-200 dark:ring-emerald-900" : "bg-zinc-300 dark:bg-zinc-600"
                    }`}
                  />
                  <span className={last ? "font-medium" : ""}>{p.step}</span>
                  <span className="block text-xs text-zinc-400">{p.timestamp}</span>
                </li>
              );
            })}
          </ol>
        </div>
      );
    }

    case "tool-requestOrderConfirmation": {
      if (part.state === "input-streaming") return <SkeletonLine caption={str.preparingSummary} />;
      const resolved = part.state === "output-available";
      return (
        <CheckoutSummary
          summary={part.input}
          resolved={resolved}
          confirmed={resolved ? part.output.confirmed : undefined}
          onRespond={(confirmed) =>
            respondToConfirmation(part.toolCallId, confirmed)
          }
        />
      );
    }

    case "tool-offerTryOn": {
      if (loading) return null;
      const { product } = part.input;
      return (
        <button
          onClick={() => useTryOnStore.getState().openFor(product)}
          className="inline-flex items-center gap-2 rounded-xl border border-violet-300 dark:border-violet-800 bg-violet-50 dark:bg-violet-950/40 px-3 py-2 text-sm"
        >
          <Sparkles size={14} className="text-violet-500" />
          Try it on — {product.name.length > 32 ? product.name.slice(0, 32) + "…" : product.name}
        </button>
      );
    }

    case "tool-addToCart":
    case "tool-updateCartQuantity": {
      if (loading) return null;
      return (
        <p className="text-xs text-zinc-400 flex items-center gap-1">
          <CheckCircle2 size={12} className="text-emerald-500" /> {str.cartUpdated}
        </p>
      );
    }

    default:
      return null;
  }
}

function friendly(reason: string): string {
  switch (reason) {
    case "rate_limited":
      return "Kapruka kade is a bit busy right now.";
    case "not_found":
      return "Couldn't find that one.";
    case "invalid":
      return "Something about that request wasn't right.";
    default:
      return "Kapruka is unreachable at the moment.";
  }
}
