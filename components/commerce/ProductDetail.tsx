"use client";

import { useState } from "react";
import { Check, ShoppingBag, ExternalLink, Sparkles } from "lucide-react";
import { useCartStore, formatLKR } from "@/lib/cart/store";
import { useTryOnStore } from "@/lib/tryon/store";
import { isWearable } from "@/lib/tryon/wearable";
import type { ProductFull } from "@/lib/kapruka/types";

export function ProductDetail({ product }: { product: ProductFull }) {
  const add = useCartStore((s) => s.add);
  const [imageIdx, setImageIdx] = useState(0);
  const [justAdded, setJustAdded] = useState(false);
  const image = product.images[imageIdx] ?? product.imageUrl;

  function handleAdd() {
    add({
      productId: product.id,
      name: product.name,
      price: product.price.amount,
      currency: product.price.currency,
      imageUrl: product.images[0] ?? product.imageUrl,
    });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1500);
  }

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden max-w-md lg:max-w-2xl lg:grid lg:grid-cols-2">
      <div>
        {image && (
          <div className="aspect-[4/3] lg:aspect-square bg-zinc-100 dark:bg-zinc-800 relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={image}
              alt={product.name}
              className="absolute inset-0 w-full h-full object-cover"
            />
          </div>
        )}
        {product.images.length > 1 && (
          <div className="flex gap-1.5 p-2">
            {product.images.slice(0, 5).map((img, i) => (
              <button
                key={img}
                onClick={() => setImageIdx(i)}
                className={`w-12 h-12 rounded-lg overflow-hidden border-2 ${
                  i === imageIdx
                    ? "border-zinc-900 dark:border-zinc-100"
                    : "border-transparent opacity-60"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="p-4 space-y-2 lg:flex lg:flex-col lg:justify-center">
        <h3 className="font-semibold leading-snug">{product.name}</h3>
        <p className="text-lg font-bold text-brand dark:text-brand-soft">
          {formatLKR(product.price.amount)}
        </p>
        {product.description && (
          <p className="text-sm text-zinc-600 dark:text-zinc-400 line-clamp-4">
            {product.description}
          </p>
        )}
        {product.variants.length > 1 && (
          <div className="flex flex-wrap gap-1.5">
            {product.variants.map((v) => (
              <span
                key={v.id}
                className={`text-xs rounded-full border px-2.5 py-1 ${
                  v.inStock
                    ? "border-zinc-300 dark:border-zinc-700"
                    : "border-zinc-200 dark:border-zinc-800 text-zinc-400 line-through"
                }`}
              >
                {v.name}
              </span>
            ))}
          </div>
        )}
        <div className="flex gap-2 pt-1">
          <button
            onClick={handleAdd}
            disabled={!product.inStock}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand text-white text-sm font-medium py-2.5 disabled:opacity-40 transition-transform active:scale-95"
          >
            {justAdded ? <Check size={15} /> : <ShoppingBag size={15} />}
            {justAdded ? "Added to cart" : "Add to cart"}
          </button>
          {(product.images[0] ?? product.imageUrl) &&
            isWearable(`${product.name} ${product.categoryName}`) && (
              <button
                onClick={() =>
                  useTryOnStore.getState().openFor({
                    id: product.id,
                    name: product.name,
                    price: product.price.amount,
                    imageUrl: (product.images[0] ?? product.imageUrl)!,
                  })
                }
                className="inline-flex items-center gap-1 rounded-xl border-2 border-brand text-brand dark:text-brand-soft text-sm font-medium px-3"
              >
                <Sparkles size={14} className="text-accent" /> Try on
              </button>
            )}
          <a
            href={product.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-xl border border-zinc-300 dark:border-zinc-700 text-sm px-3"
          >
            <ExternalLink size={14} />
          </a>
        </div>
      </div>
    </div>
  );
}
