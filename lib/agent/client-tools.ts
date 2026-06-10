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

export const tryOnTool = {
  offerTryOn: tool({
    description:
      "Open the Virtual Try-On Studio for a wearable product (clothing, sarees, shirts, " +
      "jewellery, watches, sunglasses, accessories). The customer can upload their photo — or use " +
      "their saved virtual character — and see the item fitted on them before buying. " +
      "Offer this proactively whenever you show wearables; it's a delight. " +
      "Use the exact id/name/imageUrl from the catalog result. Requires the product to have an image.",
    inputSchema: z.object({
      product: z.object({
        id: z.string(),
        name: z.string(),
        price: z.number().nullable(),
        imageUrl: z.string().describe("Product image URL from the catalog result"),
      }),
    }),
    outputSchema: z.object({
      ok: z.literal(true),
      shown: z.boolean(),
    }),
  }),
};

export const orderSummarySchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string(),
        name: z.string(),
        quantity: z.number().int().min(1),
        price: z.number().nullable().describe("Unit price in LKR"),
        icingText: z.string().optional().describe("Cakes only"),
      })
    )
    .min(1),
  recipient: z.object({
    name: z.string(),
    phone: z.string(),
  }),
  delivery: z.object({
    address: z.string(),
    city: z.string().describe("Canonical name validated via listDeliveryCities"),
    date: z.string().describe("YYYY-MM-DD, validated via checkDelivery"),
    locationType: z.enum(["house", "apartment", "office", "other"]).optional(),
    instructions: z.string().optional(),
  }),
  sender: z.object({
    name: z.string(),
    anonymous: z.boolean().optional(),
  }),
  giftMessage: z.string().optional(),
  deliveryFee: z.number().nullable().describe("Flat LKR rate from checkDelivery"),
});

export const confirmationTool = {
  requestOrderConfirmation: tool({
    description:
      "Show the customer a final order-summary card with Confirm/Edit buttons. " +
      "MANDATORY last step before createOrder — call it once every checkout detail is collected " +
      "(items, recipient, address, validated city, checked date, sender, gift message). " +
      "The result comes from the customer's actual button press: proceed to createOrder ONLY " +
      "if confirmed=true. If confirmed=false, ask what they'd like to change. " +
      "Use the exact same values in createOrder that you showed in this summary.",
    inputSchema: orderSummarySchema,
    outputSchema: z.object({
      confirmed: z.boolean(),
    }),
  }),
};

export type ClientTools = typeof clientTools &
  typeof confirmationTool &
  typeof tryOnTool;
