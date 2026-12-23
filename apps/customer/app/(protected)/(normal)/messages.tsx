import React, { useEffect, useRef } from "react";
import { useLocalSearchParams } from "expo-router";
import { MessagesScreen, useSystemFeed } from "@repo/app-ui/chat";
import { pendingOpenOrder } from "@/features/orders/components/CurrentOrdersDrawer";
import { useCurrentOrders } from "@/features/orders/hooks/useCurrentOrders";
import { PageHeader } from "@/features/navigation/components/TabletHeader";
import { backOfPage } from "@/features/navigation/backOfPage";
import { useGoBack } from "@/hooks/useGoBack";
import { useUIStore } from "@/store/uiStore";

/** The back button with the logo, and the current orders, see `PageHeader`. */
const HEADER_SIDES: [number, number] = [190, 200];

export default function MessagesPage() {
  const goBack = useGoBack();
  // Deep link: /messages?orderId=123
  const { orderId, from } = useLocalSearchParams<{ orderId?: string; from?: string }>();
  const setReopenOrders = useUIStore((s) => s.setReopenOrders);
  const { orders, isLoading, isError, refresh } = useCurrentOrders();
  const system = useSystemFeed();

  /** Return to the page underneath, with the orders drawer the chat was opened from. */
  const leaveChat = () => {
    if (from === "detail") pendingOpenOrder.id = Number(orderId);
    if (from === "detail" || from === "card") setReopenOrders(true);
    goBack();
  };
  // The back button of a tablet is in its bar
  const leave = useRef(leaveChat);
  leave.current = leaveChat;
  useEffect(() => backOfPage.hold(() => leave.current()), []);

  return (
    <>
      <MessagesScreen
        orders={orders}
        isLoading={isLoading}
        isError={isError}
        onRefresh={() => Promise.all([refresh(), system.refresh()])}
        system={system}
        onBack={goBack}
        orderId={Number(orderId) || undefined}
        onLeaveChat={leaveChat}
        barSides={HEADER_SIDES}
      />
      <PageHeader look="messages" />
    </>
  );
}
