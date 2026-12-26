import { useMemo } from "react";
import { sileo } from "@repo/app-ui";
import { openMessages, useChatFeed } from "@repo/app-ui/chat";
import { playUiSound } from "@repo/ui";
import { useLiveOrders } from "@/features/orders/useLiveOrders";

/** Follows the chat of the order, and tells when the customer writes while another page is open. */
export function MessageAlerts() {
  const { active } = useLiveOrders();
  const orders = useMemo(() => (active ? [active] : []), [active]);
  useChatFeed(orders, (message, order) => {
    playUiSound("received");
    sileo.success({
      actionType: "chat_message",
      title: message.senderName || order?.customer?.name || "Customer",
      description: message.message,
      duration: 6000,
      onReply: () => openMessages(message.orderId),
    });
  });
  return null;
}
