import React, { useMemo } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { MessagesScreen } from "@repo/app-ui/chat";
import { useLiveOrders } from "@/features/orders/useLiveOrders";

const leave = () => (router.canGoBack() ? router.back() : router.replace("/home"));

/** The chat with the customer of the order: `/messages?orderId=1` opens it at once. */
export function MessagesPage() {
  const { orderId } = useLocalSearchParams<{ orderId?: string }>();
  const { active, isLoading, isError, refresh } = useLiveOrders();
  const orders = useMemo(() => (active ? [active] : []), [active]);
  return (
    <MessagesScreen
      orders={orders}
      isLoading={isLoading}
      isError={isError}
      onRefresh={refresh}
      onBack={leave}
      orderId={Number(orderId) || undefined}
      onLeaveChat={leave}
    />
  );
}
