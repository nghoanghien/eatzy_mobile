import React, { useMemo } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { MessagesScreen } from "@repo/app-ui/chat";
import { useInbox, useInboxNotices } from "@repo/app-ui/inbox";
import { openTab } from "@/features/navigation/openTab";
import { useLiveOrders } from "@/features/orders/useLiveOrders";

const leave = () => (router.canGoBack() ? router.back() : router.replace("/home"));

/** The chat with the customer of the order, and what Eatzy has to say: `/messages?orderId=1` opens the chat at once. */
export function MessagesPage() {
  const { orderId } = useLocalSearchParams<{ orderId?: string }>();
  const { active, isLoading, isError, refresh } = useLiveOrders();
  const orders = useMemo(() => (active ? [active] : []), [active]);
  const inbox = useInbox();
  const notices = useInboxNotices(inbox, ({ notification }) => {
    if (!notification.orderId) return;
    leave();
    openTab(notification.orderId === active?.id ? "home" : "history");
  });

  return (
    <MessagesScreen
      orders={orders}
      isLoading={isLoading}
      isError={isError}
      onRefresh={() => Promise.all([refresh(), inbox.refresh()])}
      onBack={leave}
      orderId={Number(orderId) || undefined}
      onLeaveChat={leave}
      notices={notices}
    />
  );
}
