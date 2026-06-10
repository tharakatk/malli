import type { InferUITools, UIDataTypes, UIMessage } from "ai";
import type { malliTools } from "@/lib/agent/tools";
import type {
  clientTools,
  confirmationTool,
  tryOnTool,
} from "@/lib/agent/client-tools";

export const ALL_TOOL_NAMES = [
  "searchProducts",
  "getProduct",
  "compareProducts",
  "listCategories",
  "listDeliveryCities",
  "checkDelivery",
  "createOrder",
  "trackOrder",
  "addToCart",
  "updateCartQuantity",
  "requestOrderConfirmation",
  "offerTryOn",
] as const;

type AllTools = typeof malliTools &
  typeof clientTools &
  typeof confirmationTool &
  typeof tryOnTool;

export type MalliUIMessage = UIMessage<
  Record<string, never>,
  UIDataTypes,
  InferUITools<AllTools>
>;

export type MalliToolPart = Extract<
  MalliUIMessage["parts"][number],
  { type: `tool-${string}` }
>;
