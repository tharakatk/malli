// Tolerant parsers: raw MCP text payloads → shaped types.
// The MCP returns JSON *as a string* (with response_format: "json"), and
// sometimes returns plain prose like "No products found for 'cake'." —
// every parser here must survive both, plus payload drift.

import { z } from "zod";
import type {
  CategoryNode,
  CityMatch,
  DeliveryCheck,
  Money,
  OrderCreated,
  OrderTracking,
  ProductFull,
  ProductLite,
  SearchResults,
} from "./types";

/** Kapruka product names/summaries carry mangled HTML entities (e.g. "Mennapos;s", "n#160;"). */
export function cleanText(raw: string): string {
  return raw
    .replace(/n?apos;/g, "'")
    .replace(/n?amp;/g, "&")
    .replace(/n#160;/g, " ")
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/`/g, "'")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/** Search summaries open with keyword spam ("specialGifts - Kpc, Chocolates ..."). Trim to readable prose. */
function cleanSummary(raw: string): string {
  const cleaned = cleanText(raw);
  // Drop a leading "word - Tag, Tag, Tag " block if present
  const match = cleaned.match(/^[a-zA-Z]+ - (?:[\w'/]+, )*[\w'/]+ ([\s\S]*)$/);
  const body = match ? match[1] : cleaned;
  return body.length > 180 ? body.slice(0, 177) + "..." : body;
}

const moneySchema = z
  .object({
    amount: z.number().nullable().catch(null),
    currency: z.string().catch("LKR"),
  })
  .catch({ amount: null, currency: "LKR" });

function asMoney(v: unknown): Money {
  return moneySchema.parse(v);
}

function stockLevel(v: unknown): ProductLite["stockLevel"] {
  return v === "low" || v === "medium" || v === "high" ? v : "unknown";
}

function tryJson(text: string): unknown | null {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

const searchItemSchema = z
  .object({
    id: z.string(),
    name: z.string().catch("Unknown product"),
    summary: z.string().catch(""),
    in_stock: z.boolean().catch(true),
    image_url: z.string().nullable().catch(null),
    url: z.string().catch(""),
    ships_internationally: z.boolean().catch(false),
  })
  .passthrough();

function toProductLite(raw: Record<string, unknown>): ProductLite | null {
  const parsed = searchItemSchema.safeParse(raw);
  if (!parsed.success) return null;
  const p = parsed.data;
  return {
    id: p.id,
    name: cleanText(p.name),
    summary: cleanSummary(p.summary),
    price: asMoney(raw.price),
    compareAtPrice: raw.compare_at_price ? asMoney(raw.compare_at_price) : null,
    inStock: p.in_stock,
    stockLevel: stockLevel(raw.stock_level),
    imageUrl: p.image_url,
    categoryName:
      (raw.category as { name?: string } | undefined)?.name ?? "General",
    shipsInternationally: p.ships_internationally,
    url: p.url,
  };
}

export function parseSearch(text: string): SearchResults {
  if (/^no products found/i.test(text.trim())) {
    return {
      products: [],
      nextCursor: null,
      note: `${text.trim()} The catalog search matches simple concrete nouns — retry with a different or simpler term (e.g. "chocolate" instead of "chocolates for mom").`,
    };
  }
  const json = tryJson(text) as {
    results?: unknown[];
    next_cursor?: string | null;
  } | null;
  if (!json || !Array.isArray(json.results)) {
    return { products: [], nextCursor: null, note: text.slice(0, 300) };
  }
  return {
    products: json.results
      .map((r) => toProductLite(r as Record<string, unknown>))
      .filter((p): p is ProductLite => p !== null),
    nextCursor: json.next_cursor ?? null,
    note: null,
  };
}

export function parseProduct(text: string): ProductFull | null {
  const raw = tryJson(text) as Record<string, unknown> | null;
  if (!raw || typeof raw.id !== "string") return null;
  const lite = toProductLite({
    ...raw,
    image_url: Array.isArray(raw.images) ? (raw.images[0] ?? null) : null,
  });
  if (!lite) return null;
  const variants = Array.isArray(raw.variants) ? raw.variants : [];
  return {
    ...lite,
    summary: cleanText(typeof raw.summary === "string" ? raw.summary : ""),
    description: cleanText(
      typeof raw.description === "string" ? raw.description : ""
    ).slice(0, 1200),
    images: Array.isArray(raw.images)
      ? raw.images.filter((i): i is string => typeof i === "string")
      : [],
    variants: variants.map((v) => {
      const vr = v as Record<string, unknown>;
      return {
        id: String(vr.id ?? ""),
        name: variantName(vr),
        price: asMoney(vr.price),
        inStock: vr.in_stock !== false,
      };
    }),
    vendor:
      (raw.attributes as { vendor?: string } | undefined)?.vendor ?? null,
  };
}

/**
 * Partner-feed variants embed swatch image URLs in names/attributes
 * (e.g. "https://cdn.shopify.com/....jpg / Small"). Build a clean label
 * from the non-URL attribute values instead.
 */
function variantName(vr: Record<string, unknown>): string {
  const attrs = (vr.attributes ?? {}) as Record<string, unknown>;
  const parts = ["size", "color", "options"]
    .map((k) => String(attrs[k] ?? ""))
    .filter((v) => v && !v.startsWith("http"));
  if (parts.length) return cleanText(parts.join(" / "));
  const name = String(vr.name ?? "Default");
  const cleaned = name
    .split("/")
    .map((s) => s.trim())
    .filter((s) => s && !s.startsWith("http"))
    .join(" / ");
  return cleanText(cleaned || "Default");
}

export function parseCategories(text: string): CategoryNode[] {
  const json = tryJson(text) as { categories?: unknown[] } | null;
  if (!json || !Array.isArray(json.categories)) return [];
  return json.categories.map((c) => {
    const cr = c as Record<string, unknown>;
    const children = Array.isArray(cr.children) ? cr.children : [];
    return {
      name: String(cr.name ?? ""),
      url: String(cr.url ?? ""),
      children: children.map((ch) => {
        const chr = ch as Record<string, unknown>;
        return { name: String(chr.name ?? ""), url: String(chr.url ?? "") };
      }),
    };
  });
}

export function parseCities(text: string): CityMatch[] {
  const json = tryJson(text) as { cities?: unknown[] } | null;
  if (!json || !Array.isArray(json.cities)) return [];
  return json.cities.map((c) => {
    const cr = c as Record<string, unknown>;
    return {
      name: String(cr.name ?? ""),
      aliases: Array.isArray(cr.aliases) ? cr.aliases.map(String) : [],
    };
  });
}

export function parseDeliveryCheck(text: string): DeliveryCheck | null {
  const raw = tryJson(text) as Record<string, unknown> | null;
  if (!raw || typeof raw.city !== "string") return null;
  return {
    city: raw.city,
    checkedDate: String(raw.checked_date ?? ""),
    available: raw.available === true,
    rate: typeof raw.rate === "number" ? raw.rate : null,
    currency: String(raw.currency ?? "LKR"),
    reason: typeof raw.reason === "string" ? raw.reason : null,
    nextAvailableDate:
      typeof raw.next_available_date === "string"
        ? raw.next_available_date
        : null,
    perishableWarning:
      typeof raw.perishable_warning === "string"
        ? raw.perishable_warning
        : null,
  };
}

export function parseOrderCreated(text: string): OrderCreated | null {
  const raw = tryJson(text) as Record<string, unknown> | null;
  if (!raw || typeof raw.checkout_url !== "string") return null;
  const summary = (raw.summary ?? {}) as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === "number" ? v : null);
  return {
    checkoutUrl: raw.checkout_url,
    orderRef: String(raw.order_ref ?? ""),
    itemsTotal: num(summary.items_total),
    deliveryFee: num(summary.delivery_fee),
    addonsTotal: num(summary.addons_total),
    grandTotal: num(summary.grand_total),
    currency: String(summary.currency ?? "LKR"),
    expiresAt: typeof raw.expires_at === "string" ? raw.expires_at : null,
  };
}

/** Tracking `amount` may be a string ("15500.00") or an object {value, currency}. */
function parseAmount(raw: unknown): string | null {
  if (typeof raw === "string") return raw;
  if (raw && typeof raw === "object") {
    const o = raw as Record<string, unknown>;
    if (o.value != null) {
      const n = Number(o.value);
      const formatted = Number.isFinite(n) ? n.toLocaleString("en-LK") : String(o.value);
      return `${o.currency ? `${o.currency} ` : "Rs. "}${formatted}`;
    }
  }
  return null;
}

export function parseTracking(text: string): OrderTracking | null {
  const raw = tryJson(text) as Record<string, unknown> | null;
  if (!raw || typeof raw.order_number !== "string") return null;
  const recipient = raw.recipient as Record<string, unknown> | undefined;
  const progress = Array.isArray(raw.progress) ? raw.progress : [];
  const items = Array.isArray(raw.items) ? raw.items : [];
  return {
    orderNumber: raw.order_number,
    status: String(raw.status ?? "unknown"),
    statusDisplay: String(raw.status_display ?? raw.status ?? "Unknown"),
    orderDate: typeof raw.order_date === "string" ? raw.order_date : null,
    deliveryDate:
      typeof raw.delivery_date === "string" ? raw.delivery_date : null,
    amount: parseAmount(raw.amount),
    recipient: recipient
      ? {
          name: cleanText(String(recipient.name ?? "")),
          city: cleanText(String(recipient.city ?? "")),
        }
      : null,
    progress: progress.map((p) => {
      const pr = p as Record<string, unknown>;
      return {
        step: String(pr.step ?? ""),
        timestamp: String(pr.timestamp ?? ""),
      };
    }),
    items: items.map((i) => {
      const ir = i as Record<string, unknown>;
      return {
        productId: String(ir.product_id ?? ""),
        name: cleanText(String(ir.name ?? "")),
        quantity: typeof ir.quantity === "number" ? ir.quantity : 1,
        sellingPrice:
          typeof ir.selling_price === "number" ? ir.selling_price : null,
      };
    }),
    hasDeliveryPhoto: raw.has_delivery_photo === true,
    hasDeliveryVideo: raw.has_delivery_video === true,
  };
}
