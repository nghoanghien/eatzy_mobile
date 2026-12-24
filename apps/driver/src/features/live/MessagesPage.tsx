import React, { useCallback, useMemo } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { MessagesScreen, useSystemFeed } from "@repo/app-ui/chat";
import { openTab } from "@/features/navigation/openTab";
import { useLiveOrders } from "@/features/orders/useLiveOrders";

const leave = () => (router.canGoBack() ? router.back() : router.replace("/home"));

/** The chat with the customer of the order, and what Eatzy has to say: `/messages?orderId=1` opens the chat at once. */
export function MessagesPage() {
  const { orderId } = useLocalSearchParams<{ orderId?: string }>();
  const { active, isLoading, isError, refresh } = useLiveOrders();
  const orders = useMemo(() => (active ? [active] : []), [active]);
  const activeId = active?.id;
  const openOrder = useCallback(
    (id: number) => {
      leave();
      openTab(id === activeId ? "home" : "history");
    },
    [activeId],
  );
  const system = useSystemFeed(openOrder);

  return (
    <MessagesScreen
      orders={orders}
      isLoading={isLoading}
      isError={isError}
      onRefresh={() => Promise.all([refresh(), system.refresh()])}
      onBack={leave}
      orderId={Number(orderId) || undefined}
      onLeaveChat={leave}
      system={system}
    />
  );
}
