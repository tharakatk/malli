// Client-executed tools: defined here (no execute) so the model can call them;
// the browser handles them in useChat's onToolCall and reports results back.

import { tool } from "ai";
import { z } from "zod";

export const clientTools = {
  addToCart: tool({
    description:
      "Add a product to the customer's cart. Use the exact id/name/price/imageUrl from a " +
      "previous searchProducts or getProduct result — never invent them. " +
      "The cart contents are shown to you in the system prompt each turn.",
    inputSchema: z.object({
      product: z.object({
        id: z.string(),
        name: z.string(),
        price: z.number().nullable().describe("Amount in LKR from the catalog result"),
        currency: z.string().default("LKR"),
        imageUrl: z.string().nullable().default(null),
      }),
      quantity: z.number().int().min(1).max(99).default(1),
    }),
    outputSchema: z.object({
      ok: z.literal(true),
      cartCount: z.number(),
    }),
  }),

  updateCartQuantity: tool({
    description:
      "Change the quantity of a cart line, or remove it entirely with quantity 0. " +
      "Use when the customer says things like 'make it two' or 'remove the chocolates'.",
    inputSchema: z.object({
      productId: z.string(),
      quantity: z.number().int().min(0).max(99).describe("0 removes the item"),
    }),
    outputSchema: z.object({
      ok: z.literal(true),
      cartCount: z.number(),
    }),
  }),
};

export type ClientTools = typeof clientTools;
