import type { OrderResponse } from "@repo/types";
import type { ChatMessageNotification } from "@repo/socket";

interface ChatHost {
  /** Who this app is for: the messages of the other one stand on the left. */
  role: ChatMessageNotification["senderType"];
  /** The card of the order on top of a conversation. */
  openOrder: (orderId: number) => void;
}

const WORDS = {
  CUSTOMER: {
    partner: "Assigned Driver",
    partners: "Drivers",
    fallbackName: "Driver",
    empty: "Start the conversation by sending a message to your assigned driver.",
    noOrders: "You don't have any active orders right now. Ready to satisfy your cravings?",
  },
  DRIVER: {
    partner: "Customer",
    partners: "Customers",
    fallbackName: "Customer",
    empty: "Tell your customer where you are, or ask for the way to the door.",
    noOrders: "The orders that you are delivering appear here, each with its customer.",
  },
};

let host: ChatHost = { role: "CUSTOMER", openOrder: () => {} };

/** Call once at module scope in the root layout. */
export const configureChat = (next: ChatHost) => {
  host = next;
};
export const chatHost = () => host;
export const chatWords = () => WORDS[host.role];

/** The person at the other end of the chat of an order. */
export function partnerOf(order: OrderResponse): { name?: string; avatarUrl?: string } | undefined {
  return host.role === "CUSTOMER" ? order.driver : order.customer;
}

/** There is nobody to write to before a driver has the order. */
export const hasChat = (order: OrderResponse) => !!order.id && !!order.driver;
