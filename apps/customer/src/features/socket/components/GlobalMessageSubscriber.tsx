import { useMMKVBoolean } from "react-native-mmkv";
import { sileo } from "@repo/app-ui";
import { openMessages, useChatFeed } from "@repo/app-ui/chat";
import { playUiSound } from "@repo/ui";
import { MESSAGES_KEY } from "../messagesKey";
import { useCurrentOrders } from "@/features/orders/hooks/useCurrentOrders";

/** Follows the chats of the active orders, and tells when a driver writes while another page is open. */
export function GlobalMessageSubscriber() {
  const { orders } = useCurrentOrders();
  const [isWanted = true] = useMMKVBoolean(MESSAGES_KEY);
  useChatFeed(orders, (message, order) => {
    if (!isWanted) return;
    playUiSound("received");
    sileo.success({
      actionType: "chat_message",
      title: message.senderName || "Tài xế",
      description: message.message,
      avatarUrl: order?.driver?.avatarUrl || undefined,
      duration: 6000,
      onReply: () => openMessages(message.orderId),
    });
  });
  return null;
}
