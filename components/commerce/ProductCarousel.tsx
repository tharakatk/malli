"use client";

import { motion } from "motion/react";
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
    <div className="-mx-4 px-4 lg:-mx-8 lg:px-8 flex gap-3 lg:gap-4 overflow-x-auto snap-x snap-mandatory pb-2 scrollbar-thin">
      {products.map((p, i) => (
        <motion.div
          key={p.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05, duration: 0.25 }}
          className="snap-start"
        >
          <ProductCard product={p} onAskDetails={onAskDetails} />
        </motion.div>
      ))}
    </div>
  );
}
