import { useRouter } from "expo-router";
import { sileo } from "@repo/app-ui";
import { useChatFeed } from "@repo/app-ui/chat";
import { notifyAway } from "@repo/app-ui/order-live";
import { playUiSound } from "@repo/ui";
import { useCurrentOrders } from "@/features/orders/hooks/useCurrentOrders";

/** Follows the chats of the active orders, and tells when a driver writes while another page is open. */
export function GlobalMessageSubscriber() {
  const router = useRouter();
  const { orders } = useCurrentOrders();
  useChatFeed(orders, (message, order) => {
    const isTold = notifyAway({
      id: `chat-${message.orderId}`,
      title: message.senderName || "Tài xế",
      body: message.message,
      url: `eatzy-customer://home?chat=${message.orderId}`,
    });
    if (isTold) return;
    playUiSound("received");
    sileo.success({
      actionType: "chat_message",
      title: message.senderName || "Tài xế",
      description: message.message,
      avatarUrl: order?.driver?.avatarUrl || undefined,
      duration: 6000,
      onReply: () => router.push({ pathname: "/messages", params: { orderId: String(message.orderId) } }),
    });
  });
  return null;
}
