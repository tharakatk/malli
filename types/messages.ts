import type { InferUITools, UIDataTypes, UIMessage } from "ai";
import type { malliTools } from "@/lib/agent/tools";
import type { clientTools, confirmationTool } from "@/lib/agent/client-tools";

export const ALL_TOOL_NAMES = [
  "searchProducts",
  "getProduct",
  "listCategories",
  "listDeliveryCities",
  "checkDelivery",
  "createOrder",
  "trackOrder",
  "addToCart",
  "updateCartQuantity",
  "requestOrderConfirmation",
] as const;

type AllTools = typeof malliTools & typeof clientTools & typeof confirmationTool;

export type MalliUIMessage = UIMessage<
  Record<string, never>,
  UIDataTypes,
  InferUITools<AllTools>
>;

export type MalliToolPart = Extract<
  MalliUIMessage["parts"][number],
  { type: `tool-${string}` }
>;
