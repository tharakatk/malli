// The 7 Kapruka MCP tools, hand-wrapped as AI SDK tools.
// Descriptions are prompt engineering: they encode the playbook rules that
// keep Haiku on-rails. execute() shapes raw payloads into exactly what the
// UI components (Phase 2) and the model need.

import { tool } from "ai";
import { z } from "zod";
import { callKaprukaTool, KaprukaToolError } from "@/lib/kapruka/client";
import {
  parseCategories,
  parseCities,
  parseDeliveryCheck,
  parseOrderCreated,
  parseProduct,
  parseSearch,
  parseTracking,
} from "@/lib/kapruka/shapes";
import type { KaprukaFailure } from "@/lib/kapruka/types";

function failure(e: unknown): KaprukaFailure {
  if (e instanceof KaprukaToolError) {
    const msg = e.message.replace(/^Error( \([^)]+\))?:\s*/i, "");
    return {
      ok: false,
      reason: e.rateLimited
        ? "rate_limited"
        : /not found|no such/i.test(msg)
          ? "not_found"
          : /validation|invalid|must be/i.test(msg)
            ? "invalid"
            : "unavailable",
      message: msg.slice(0, 300),
    };
  }
  return {
    ok: false,
    reason: "unavailable",
    message: "Kapruka is unreachable right now.",
  };
}

export const malliTools = {
  searchProducts: tool({
    description:
      "Search the Kapruka catalog by keyword. Results render as a visual product carousel — " +
      "NEVER re-list the products in prose; add at most 1-2 short opinionated sentences instead. " +
      "IMPORTANT: the search index matches simple concrete nouns. If you get zero results, retry " +
      "once or twice with a simpler or related term ('chocolate' not 'chocolates for mom'; " +
      "'saree' not 'traditional wear'). Use min/max price to respect the user's budget.",
    inputSchema: z.object({
      query: z.string().min(3).describe("Simple concrete search term, e.g. 'chocolate', 'saree', 'perfume'"),
      category: z.string().optional().describe("Optional category name filter from listCategories"),
      minPrice: z.number().min(0).optional().describe("Min price in LKR"),
      maxPrice: z.number().min(0).optional().describe("Max price in LKR"),
      sort: z
        .enum(["relevance", "price_asc", "price_desc", "newest", "bestseller"])
        .optional(),
      limit: z.number().int().min(1).max(12).optional().describe("Default 8"),
    }),
    execute: async ({ query, category, minPrice, maxPrice, sort, limit }) => {
      try {
        const text = await callKaprukaTool("kapruka_search_products", {
          q: query,
          category,
          min_price: minPrice,
          max_price: maxPrice,
          sort,
          limit: limit ?? 8,
        });
        return { ok: true as const, ...parseSearch(text) };
      } catch (e) {
        return failure(e);
      }
    },
  }),

  getProduct: tool({
    description:
      "Fetch full details (description, all images, variants) for one product by ID. " +
      "Use when the user wants to know more about a specific result, or to compare 2-3 products " +
      "(call once per product). The result renders as a rich detail card — keep your prose short.",
    inputSchema: z.object({
      productId: z.string().min(3).describe("Exact product id from searchProducts, e.g. 'GIFTSET00572'"),
    }),
    execute: async ({ productId }) => {
      try {
        const text = await callKaprukaTool("kapruka_get_product", {
          product_id: productId,
        });
        const product = parseProduct(text);
        if (!product)
          return {
            ok: false as const,
            reason: "not_found" as const,
            message: text.slice(0, 200),
          };
        return { ok: true as const, product };
      } catch (e) {
        return failure(e);
      }
    },
  }),

  compareProducts: tool({
    description:
      "Compare 2-4 products side by side. Renders as a comparison table — useful when the " +
      "customer is torn between options ('which one should I get?'). Pass exact product ids " +
      "from earlier results. Add one short opinionated verdict after; don't repeat the table in prose.",
    inputSchema: z.object({
      productIds: z.array(z.string().min(3)).min(2).max(4),
    }),
    execute: async ({ productIds }) => {
      try {
        const texts = await Promise.all(
          productIds.map((id) =>
            callKaprukaTool("kapruka_get_product", { product_id: id })
          )
        );
        const products = texts
          .map(parseProduct)
          .filter((p): p is NonNullable<typeof p> => p !== null);
        if (products.length < 2)
          return {
            ok: false as const,
            reason: "not_found" as const,
            message: "Couldn't fetch enough of those products to compare.",
          };
        return { ok: true as const, products };
      } catch (e) {
        return failure(e);
      }
    },
  }),

  listCategories: tool({
    description:
      "Browse Kapruka's category tree. Call when the user is vague about what they want " +
      "('just browsing', 'gift ideas'). Renders as tappable category chips.",
    inputSchema: z.object({
      depth: z.number().int().min(1).max(2).optional().describe("1 = top-level only (default), 2 = include sub-categories"),
    }),
    execute: async ({ depth }) => {
      try {
        const text = await callKaprukaTool("kapruka_list_categories", {
          depth: depth ?? 1,
        });
        return { ok: true as const, categories: parseCategories(text) };
      } catch (e) {
        return failure(e);
      }
    },
  }),

  listDeliveryCities: tool({
    description:
      "Find Kapruka-deliverable Sri Lankan cities matching a name or alias. " +
      "The delivery city on an order MUST be an exact canonical name returned by this tool — " +
      "never pass the user's free-text spelling to checkDelivery or createOrder without " +
      "validating it here first. Pass the user's spelling as the query; it fuzzy-matches aliases.",
    inputSchema: z.object({
      query: z.string().min(2).describe("User's city spelling, e.g. 'kandy', 'colombo', 'nugegoda'"),
      limit: z.number().int().min(1).max(20).optional(),
    }),
    execute: async ({ query, limit }) => {
      try {
        const text = await callKaprukaTool("kapruka_list_delivery_cities", {
          query,
          limit: limit ?? 10,
        });
        return { ok: true as const, cities: parseCities(text) };
      } catch (e) {
        return failure(e);
      }
    },
  }),

  checkDelivery: tool({
    description:
      "Check whether Kapruka can deliver to a city on a date, and the flat delivery rate (LKR). " +
      "MUST be called before createOrder whenever a delivery date matters (birthdays, Avurudu, Poya — " +
      "couriers may not run on Poya days). If available=false, offer the nextAvailableDate to the user. " +
      "Pass the productId for perishables (cakes/flowers) to get freshness warnings.",
    inputSchema: z.object({
      city: z.string().min(2).describe("Canonical city name from listDeliveryCities"),
      deliveryDate: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .optional()
        .describe("YYYY-MM-DD (Sri Lanka time). Omit to check today."),
      productId: z.string().optional().describe("Enables perishable freshness warnings"),
    }),
    execute: async ({ city, deliveryDate, productId }) => {
      try {
        const text = await callKaprukaTool("kapruka_check_delivery", {
          city,
          delivery_date: deliveryDate,
          product_id: productId,
        });
        const check = parseDeliveryCheck(text);
        if (!check)
          return {
            ok: false as const,
            reason: "invalid" as const,
            message: text.slice(0, 200),
          };
        return { ok: true as const, check };
      } catch (e) {
        return failure(e);
      }
    },
  }),

  createOrder: tool({
    description:
      "Create a real Kapruka guest-checkout order and return a pay link. " +
      "STRICT preconditions — ALL must already be done: (1) the user EXPLICITLY confirmed the final " +
      "order summary, (2) city was validated via listDeliveryCities, (3) the date passed checkDelivery. " +
      "NEVER call this twice for the same confirmation. Prices lock for 60 minutes on the pay link.",
    inputSchema: z.object({
      cart: z
        .array(
          z.object({
            productId: z.string(),
            quantity: z.number().int().min(1).max(99).default(1),
            icingText: z.string().max(120).optional().describe("Cakes only — icing message"),
          })
        )
        .min(1)
        .max(30),
      recipient: z.object({
        name: z.string().min(1).max(80),
        phone: z.string().min(7).max(30).describe("E.164 (+9477...) or local (077...) format"),
      }),
      delivery: z.object({
        address: z.string().min(3).max(250),
        city: z.string().describe("Canonical name validated via listDeliveryCities"),
        locationType: z.enum(["house", "apartment", "office", "other"]).optional(),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("Validated via checkDelivery"),
        instructions: z.string().max(250).optional(),
      }),
      sender: z.object({
        name: z.string().min(1).max(80),
        anonymous: z.boolean().optional(),
      }),
      giftMessage: z.string().max(300).optional().describe("Gift card message — offer to write one!"),
    }),
    execute: async ({ cart, recipient, delivery, sender, giftMessage }) => {
      try {
        const text = await callKaprukaTool("kapruka_create_order", {
          cart: cart.map((c) => ({
            product_id: c.productId,
            quantity: c.quantity,
            icing_text: c.icingText,
          })),
          recipient,
          delivery: {
            address: delivery.address,
            city: delivery.city,
            location_type: delivery.locationType,
            date: delivery.date,
            instructions: delivery.instructions,
          },
          sender,
          gift_message: giftMessage,
        });
        const order = parseOrderCreated(text);
        if (!order)
          return {
            ok: false as const,
            reason: "invalid" as const,
            message: text.slice(0, 300),
          };
        return { ok: true as const, order };
      } catch (e) {
        return failure(e);
      }
    },
  }),

  trackOrder: tool({
    description:
      "Track a paid Kapruka order by its order number (e.g. 'VIMP34456CB2' — from the user's " +
      "confirmation email, NOT the order_ref from createOrder). Renders as a status timeline.",
    inputSchema: z.object({
      orderNumber: z.string().min(4).max(40),
    }),
    execute: async ({ orderNumber }) => {
      try {
        const text = await callKaprukaTool("kapruka_track_order", {
          order_number: orderNumber,
        });
        const tracking = parseTracking(text);
        if (!tracking)
          return {
            ok: false as const,
            reason: "not_found" as const,
            message: text.slice(0, 200),
          };
        return { ok: true as const, tracking };
      } catch (e) {
        return failure(e);
      }
    },
  }),
};

export type MalliTools = typeof malliTools;
