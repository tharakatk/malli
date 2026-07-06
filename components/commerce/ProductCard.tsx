"use client";

import { ShoppingBag, Check, Sparkles } from "lucide-react";
import { useState } from "react";
import { useCartStore, formatLKR } from "@/lib/cart/store";
import { useTryOnStore } from "@/lib/tryon/store";
import { isWearable } from "@/lib/tryon/wearable";
import type { ProductLite } from "@/lib/kapruka/types";

export function ProductCard({
  product,
  onAskDetails,
}: {
  product: ProductLite;
  onAskDetails?: (p: ProductLite) => void;
}) {
  const add = useCartStore((s) => s.add);
  const [justAdded, setJustAdded] = useState(false);

  function handleAdd() {
    add({
      productId: product.id,
      name: product.name,
      price: product.price.amount,
      currency: product.price.currency,
      imageUrl: product.imageUrl,
    });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1500);
  }

  return (
    <div className="w-44 sm:w-52 lg:w-60 xl:w-64 shrink-0 snap-start rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden flex flex-col">
      <div className="aspect-square bg-zinc-100 dark:bg-zinc-800 relative">
        {product.imageUrl ? (
          // Product images span many CDN hosts — plain img avoids
          // next/image remotePatterns whack-a-mole.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.imageUrl}
            alt={product.name}
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-zinc-300">
            <ShoppingBag size={32} />
          </div>
        )}
        {!product.inStock && (
          <span className="absolute top-2 left-2 text-[10px] font-medium bg-zinc-900/80 text-white rounded-full px-2 py-0.5">
            Out of stock
          </span>
        )}
        {product.imageUrl &&
          isWearable(`${product.name} ${product.categoryName}`) && (
            <button
              onClick={() =>
                useTryOnStore.getState().openFor({
                  id: product.id,
                  name: product.name,
                  price: product.price.amount,
                  imageUrl: product.imageUrl!,
                })
              }
              className="absolute bottom-2 right-2 inline-flex items-center gap-1 text-[10px] font-semibold bg-white/95 dark:bg-zinc-900/95 text-brand dark:text-brand-soft rounded-full px-2 py-1 shadow-md ring-1 ring-brand/25"
            >
              <Sparkles size={10} className="text-accent" /> Try on
            </button>
          )}
      </div>
      <div className="p-3 flex flex-col gap-1 flex-1">
        <p className="text-sm font-medium leading-snug line-clamp-2">
          {product.name}
        </p>
        <p className="text-sm font-semibold text-brand dark:text-brand-soft">
          {formatLKR(product.price.amount)}
        </p>
        <div className="mt-auto pt-2 flex gap-1.5">
          <button
            onClick={handleAdd}
            disabled={!product.inStock}
            className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-brand text-white text-xs font-medium py-1.5 disabled:opacity-40 transition-transform active:scale-95"
          >
            {justAdded ? <Check size={13} /> : <ShoppingBag size={13} />}
            {justAdded ? "Added" : "Add"}
          </button>
          {onAskDetails && (
            <button
              onClick={() => onAskDetails(product)}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs px-2 py-1.5"
            >
              Details
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
