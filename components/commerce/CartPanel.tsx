"use client";

import { X, Minus, Plus, ShoppingBag } from "lucide-react";
import { motion } from "motion/react";
import {
  useCartStore,
  cartTotal,
  cartCount,
  formatLKR,
} from "@/lib/cart/store";
import { useStrings } from "@/lib/i18n/locale-store";

export function CartButton() {
  const lines = useCartStore((s) => s.lines);
  const setOpen = useCartStore((s) => s.setOpen);
  const count = cartCount(lines);
  return (
    <button
      onClick={() => setOpen(true)}
      className="relative rounded-full border border-zinc-300 dark:border-zinc-700 p-2"
      aria-label="Open cart"
    >
      <ShoppingBag size={18} />
      {count > 0 && (
        <motion.span
          key={count}
          initial={{ scale: 0.4 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 500, damping: 18 }}
          className="absolute -top-1.5 -right-1.5 min-w-5 h-5 rounded-full bg-emerald-600 text-white text-[11px] font-semibold flex items-center justify-center px-1"
        >
          {count}
        </motion.span>
      )}
    </button>
  );
}

export function CartPanel({ onCheckout }: { onCheckout: () => void }) {
  const { lines, isOpen, setOpen, setQuantity } = useCartStore();
  const str = useStrings();
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div
        className="absolute inset-0 bg-black/40"
        onClick={() => setOpen(false)}
      />
      <aside className="absolute right-0 top-0 h-full w-full max-w-sm bg-white dark:bg-zinc-900 shadow-2xl flex flex-col">
        <header className="flex items-center justify-between px-4 py-3 border-b border-zinc-200 dark:border-zinc-800">
          <h2 className="font-semibold">{str.cartTitle}</h2>
          <button onClick={() => setOpen(false)} aria-label="Close cart">
            <X size={18} />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          {lines.length === 0 && (
            <p className="text-sm text-zinc-400 text-center mt-12">
              {str.cartEmpty}
            </p>
          )}
          {lines.map((l) => (
            <div key={l.productId} className="flex gap-3 items-center">
              <div className="w-14 h-14 rounded-lg bg-zinc-100 dark:bg-zinc-800 overflow-hidden shrink-0">
                {l.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={l.imageUrl}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{l.name}</p>
                <p className="text-sm text-emerald-700 dark:text-emerald-400">
                  {formatLKR(l.price)}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setQuantity(l.productId, l.quantity - 1)}
                  className="rounded-md border border-zinc-300 dark:border-zinc-700 p-1"
                  aria-label="Decrease quantity"
                >
                  <Minus size={12} />
                </button>
                <span className="text-sm w-5 text-center">{l.quantity}</span>
                <button
                  onClick={() => setQuantity(l.productId, l.quantity + 1)}
                  className="rounded-md border border-zinc-300 dark:border-zinc-700 p-1"
                  aria-label="Increase quantity"
                >
                  <Plus size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>

        {lines.length > 0 && (
          <footer className="border-t border-zinc-200 dark:border-zinc-800 p-4 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-zinc-500">{str.itemsTotal}</span>
              <span className="font-semibold">
                {formatLKR(cartTotal(lines))}
              </span>
            </div>
            <p className="text-xs text-zinc-400">{str.deliveryNote}</p>
            <button
              onClick={() => {
                setOpen(false);
                onCheckout();
              }}
              className="w-full rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-medium py-2.5"
            >
              {str.checkoutBtn}
            </button>
          </footer>
        )}
      </aside>
    </div>
  );
}
