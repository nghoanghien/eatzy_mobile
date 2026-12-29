import React from "react";
import { router, useLocalSearchParams } from "expo-router";
import { MessagesScreen } from "@repo/app-ui/chat";
import { useInboxNotices } from "@repo/app-ui/inbox";
import { useCustomerInbox } from "@/features/inbox/useCustomerInbox";
import { pendingOpenOrder } from "@/features/orders/components/CurrentOrdersDrawer";
import { useCurrentOrders } from "@/features/orders/hooks/useCurrentOrders";
import { useGoBack } from "@/hooks/useGoBack";
import { useUIStore } from "@/store/uiStore";

export default function MessagesPage() {
  const goBack = useGoBack();
  // Deep link: /messages?orderId=123
  const { orderId, from } = useLocalSearchParams<{ orderId?: string; from?: string }>();
  const setReopenOrders = useUIStore((s) => s.setReopenOrders);
  const { orders, isLoading, isError, refresh } = useCurrentOrders();

  /** Return to the page underneath, with the orders drawer the chat was opened from. */
  const leaveChat = () => {
    if (from === "detail") pendingOpenOrder.id = Number(orderId);
    if (from === "detail" || from === "card") setReopenOrders(true);
    goBack();
  };

  const inbox = useCustomerInbox();
  const notices = useInboxNotices(inbox, ({ notification: { orderId: id } }) => {
    if (!id) return;
    const isActive = orders.some((order) => order.id === id);
    if (isActive) {
      pendingOpenOrder.id = id;
      setReopenOrders(true);
    }
    goBack();
    if (!isActive) requestAnimationFrame(() => router.navigate("/order-history"));
  });

  return (
    <MessagesScreen
      orders={orders}
      isLoading={isLoading}
      isError={isError}
      onRefresh={() => Promise.all([refresh(), inbox.refresh()])}
      onBack={goBack}
      orderId={Number(orderId) || undefined}
      onLeaveChat={leaveChat}
      notices={notices}
    />
  );
}
