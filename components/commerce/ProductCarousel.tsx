"use client";

import type { ProductLite } from "@/lib/kapruka/types";
import { ProductCard } from "./ProductCard";

export function ProductCarousel({
  products,
  onAskDetails,
}: {
  products: ProductLite[];
  onAskDetails?: (p: ProductLite) => void;
}) {
  if (products.length === 0) return null;
  return (
    <div className="-mx-4 px-4 flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 scrollbar-thin">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} onAskDetails={onAskDetails} />
      ))}
    </div>
  );
}
