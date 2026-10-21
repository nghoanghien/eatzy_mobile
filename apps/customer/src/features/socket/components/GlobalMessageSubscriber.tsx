import { useEffect, useRef } from "react";
import { useRouter } from "expo-router";
import { useSocket, type ChatMessageNotification } from "@repo/socket";
import { useMessageSound } from "@repo/hooks";
import { useAuthStore } from "@repo/store";
import { sileo } from "@/components/DynamicIslandToast";
import { useCurrentOrders } from "@/features/orders/hooks/useCurrentOrders";
import { useUIStore } from "@/store/uiStore";

const chatDestination = (orderId: number) => `/user/queue/chat/order/${orderId}`;

/**
 * Listens to the chat queue of every active order and raises an in-app toast + sound when the
 * driver writes while the customer is not already looking at that conversation.
 */
export function GlobalMessageSubscriber() {
  const router = useRouter();
  const { connected, subscribe, unsubscribe } = useSocket();
  const { orders } = useCurrentOrders();
  const userId = useAuthStore((s) => s.user?.id);
  const { playMessageSound } = useMessageSound({ currentUserId: String(userId ?? "") });

  const subscribed = useRef<Set<string>>(new Set());
  // Latest values for the socket callback (avoids re-subscribing on every change)
  const ordersRef = useRef(orders);
  ordersRef.current = orders;
  const playRef = useRef(playMessageSound);
  playRef.current = playMessageSound;

  useEffect(() => {
    if (!connected) {
      subscribed.current.clear();
      return;
    }

    const activeIds = new Set(orders.map((o) => o.id));

    // 1. Drop subscriptions of orders that finished
    subscribed.current.forEach((dest) => {
      const match = dest.match(/\/user\/queue\/chat\/order\/(\d+)/);
      if (match && !activeIds.has(parseInt(match[1], 10))) {
        unsubscribe(dest);
        subscribed.current.delete(dest);
      }
    });

    // 2. Subscribe to new active orders
    orders.forEach((order) => {
      const destination = chatDestination(order.id);
      if (subscribed.current.has(destination)) return;

      subscribe(destination, (data: unknown) => {
        const msg = data as ChatMessageNotification;
        if (!msg || msg.senderType !== "DRIVER") return;

        // Skip when the user is already reading this conversation
        const viewing = useUIStore.getState().activeChatOrderId === String(msg.orderId);
        if (viewing) return;

        playRef.current();
        const matched = ordersRef.current.find((o) => o.id === msg.orderId);
        sileo.success({
          actionType: "new_message",
          title: msg.senderName || "Tài xế",
          description: msg.message,
          avatarUrl: matched?.driver?.avatarUrl || undefined,
          duration: 6000,
          onReply: () => router.push({ pathname: "/messages", params: { orderId: String(msg.orderId) } }),
        });
      });
      subscribed.current.add(destination);
    });
  }, [connected, orders, subscribe, unsubscribe, router]);

  return null;
}
