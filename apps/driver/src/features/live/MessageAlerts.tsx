import { useMemo } from "react";
import { sileo } from "@repo/app-ui";
import { openMessages, useChatFeed } from "@repo/app-ui/chat";
import { notifyAway } from "@repo/app-ui/order-live";
import { playUiSound } from "@repo/ui";
import { useLiveOrders } from "@/features/orders/useLiveOrders";

/** Follows the chat of the order, and tells when the customer writes while another page is open. */
export function MessageAlerts() {
  const { active } = useLiveOrders();
  const orders = useMemo(() => (active ? [active] : []), [active]);
  useChatFeed(orders, (message, order) => {
    const title = message.senderName || order?.customer?.name || "Customer";
    const url = `eatzy-driver://home?chat=${message.orderId}`;
    if (notifyAway({ id: `chat-${message.orderId}`, title, body: message.message, url })) return;
    playUiSound("received");
    sileo.success({
      actionType: "chat_message",
      title,
      description: message.message,
      duration: 6000,
      onReply: () => openMessages(message.orderId),
    });
  });
  return null;
}
