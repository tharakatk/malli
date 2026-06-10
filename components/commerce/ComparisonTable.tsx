"use client";

import { Check, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { useCartStore, formatLKR } from "@/lib/cart/store";
import type { ProductFull } from "@/lib/kapruka/types";

function AddButton({ product }: { product: ProductFull }) {
  const add = useCartStore((s) => s.add);
  const [justAdded, setJustAdded] = useState(false);
  return (
    <button
      onClick={() => {
        add({
          productId: product.id,
          name: product.name,
          price: product.price.amount,
          currency: product.price.currency,
          imageUrl: product.images[0] ?? product.imageUrl,
        });
        setJustAdded(true);
        setTimeout(() => setJustAdded(false), 1500);
      }}
      disabled={!product.inStock}
      className="w-full inline-flex items-center justify-center gap-1 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium py-1.5 disabled:opacity-40"
    >
      {justAdded ? <Check size={12} /> : <ShoppingBag size={12} />}
      {justAdded ? "Added" : "Add"}
    </button>
  );
}

export function ComparisonTable({ products }: { products: ProductFull[] }) {
  return (
    <div className="-mx-4 px-4 overflow-x-auto">
      <div
        className="grid gap-2 min-w-fit"
        style={{ gridTemplateColumns: `repeat(${products.length}, minmax(10rem, 14rem))` }}
      >
        {products.map((p) => (
          <div
            key={p.id}
            className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden flex flex-col"
          >
            <div className="aspect-square bg-zinc-100 dark:bg-zinc-800 relative">
              {(p.images[0] ?? p.imageUrl) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={p.images[0] ?? p.imageUrl ?? ""}
                  alt={p.name}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}
            </div>
            <div className="p-3 flex flex-col gap-1.5 flex-1 text-sm">
              <p className="font-medium leading-snug line-clamp-2">{p.name}</p>
              <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                {formatLKR(p.price.amount)}
              </p>
              <p className="text-xs text-zinc-500">
                {p.inStock
                  ? p.stockLevel === "low"
                    ? "⚠️ Low stock"
                    : "✓ In stock"
                  : "✗ Out of stock"}
              </p>
              {p.vendor && (
                <p className="text-xs text-zinc-400">by {p.vendor}</p>
              )}
              {p.description && (
                <p className="text-xs text-zinc-500 line-clamp-3">
                  {p.description}
                </p>
              )}
              <div className="mt-auto pt-2">
                <AddButton product={p} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
