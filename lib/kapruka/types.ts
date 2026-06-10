// Shaped types — what our UI components and the model actually consume.
// Derived from live MCP payloads captured in scripts/probe-samples*.json.

export interface Money {
  amount: number | null;
  currency: string;
}

export interface ProductLite {
  id: string;
  name: string;
  summary: string;
  price: Money;
  compareAtPrice: Money | null;
  inStock: boolean;
  stockLevel: "low" | "medium" | "high" | "unknown";
  imageUrl: string | null;
  categoryName: string;
  shipsInternationally: boolean;
  url: string;
}

export interface ProductFull extends ProductLite {
  description: string;
  images: string[];
  variants: Array<{
    id: string;
    name: string;
    price: Money;
    inStock: boolean;
  }>;
  vendor: string | null;
}

export interface SearchResults {
  products: ProductLite[];
  nextCursor: string | null;
  /** Populated when the catalog returned zero hits — tells the model to retry differently. */
  note: string | null;
}

export interface CategoryNode {
  name: string;
  url: string;
  children: Array<{ name: string; url: string }>;
}

export interface CityMatch {
  name: string;
  aliases: string[];
}

export interface DeliveryCheck {
  city: string;
  checkedDate: string;
  available: boolean;
  rate: number | null;
  currency: string;
  reason: string | null;
  nextAvailableDate: string | null;
  perishableWarning: string | null;
}

export interface OrderCreated {
  checkoutUrl: string;
  orderRef: string;
  itemsTotal: number | null;
  deliveryFee: number | null;
  addonsTotal: number | null;
  grandTotal: number | null;
  currency: string;
  expiresAt: string | null;
}

export interface OrderTracking {
  orderNumber: string;
  status: string;
  statusDisplay: string;
  orderDate: string | null;
  deliveryDate: string | null;
  amount: string | null;
  recipient: { name: string; city: string } | null;
  progress: Array<{ step: string; timestamp: string }>;
  items: Array<{ productId: string; name: string; quantity: number; sellingPrice: number | null }>;
  hasDeliveryPhoto: boolean;
  hasDeliveryVideo: boolean;
}

export type KaprukaFailure = {
  ok: false;
  reason: "not_found" | "rate_limited" | "unavailable" | "invalid";
  message: string;
};

export type KaprukaResult<T> = ({ ok: true } & T) | KaprukaFailure;
