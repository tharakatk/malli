"use client";

// Client cart — the source of truth. Malli mutates it via client-side tools
// (addToCart/updateCartQuantity); the user mutates it directly in the UI.
// A snapshot rides along with every chat request so the model stays cart-aware.

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartLine {
  productId: string;
  name: string;
  price: number | null;
  currency: string;
  imageUrl: string | null;
  quantity: number;
}

interface CartState {
  lines: CartLine[];
  isOpen: boolean;
  add: (line: Omit<CartLine, "quantity">, quantity?: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  clear: () => void;
  setOpen: (open: boolean) => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      isOpen: false,
      add: (line, quantity = 1) =>
        set((s) => {
          const existing = s.lines.find((l) => l.productId === line.productId);
          if (existing) {
            return {
              lines: s.lines.map((l) =>
                l.productId === line.productId
                  ? { ...l, quantity: Math.min(99, l.quantity + quantity) }
                  : l
              ),
            };
          }
          return { lines: [...s.lines, { ...line, quantity }] };
        }),
      setQuantity: (productId, quantity) =>
        set((s) => ({
          lines:
            quantity <= 0
              ? s.lines.filter((l) => l.productId !== productId)
              : s.lines.map((l) =>
                  l.productId === productId
                    ? { ...l, quantity: Math.min(99, quantity) }
                    : l
                ),
        })),
      clear: () => set({ lines: [] }),
      setOpen: (open) => set({ isOpen: open }),
    }),
    { name: "malli-cart", partialize: (s) => ({ lines: s.lines }) }
  )
);

export function cartTotal(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + (l.price ?? 0) * l.quantity, 0);
}

export function cartCount(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.quantity, 0);
}

export function formatLKR(amount: number | null): string {
  if (amount === null) return "Price on request";
  return `Rs. ${amount.toLocaleString("en-LK")}`;
}
