import React, { memo } from "react";
import { StatusBar } from "expo-status-bar";
import { MessagesLayer, MessagesScreen, closeMessages, useMessagesStore, useSystemFeed } from "@repo/app-ui/chat";
import { useCurrentOrders } from "@/features/orders/hooks/useCurrentOrders";

function Screen() {
  const isOpen = useMessagesStore((s) => s.isOpen);
  const orderId = useMessagesStore((s) => s.orderId);
  const { orders, isLoading, isError, refresh } = useCurrentOrders();
  const system = useSystemFeed();
  return (
    <MessagesScreen
      isAway={!isOpen}
      orders={orders}
      isLoading={isLoading}
      isError={isError}
      onRefresh={() => Promise.all([refresh(), system.refresh()])}
      system={system}
      onBack={closeMessages}
      orderId={orderId}
      onLeaveChat={closeMessages}
    />
  );
}

/** The messages on a phone, see `MessagesLayer`. */
export const Messages = memo(function Messages() {
  const isOpen = useMessagesStore((s) => s.isOpen);
  return (
    <>
      {isOpen && <StatusBar style="dark" animated />}
      <MessagesLayer>
        <Screen />
      </MessagesLayer>
    </>
  );
});
