import React from "react";
import { useLocalSearchParams } from "expo-router";
import { MessagesScreen } from "@repo/app-ui/chat";
import { useCustomerFeed } from "@/features/inbox/useCustomerInbox";
import { HEADER_SIDES } from "@/features/messages/Messages";
import { useCurrentOrders } from "@/features/orders/hooks/useCurrentOrders";
import { PageHeader } from "@/features/navigation/components/TabletHeader";
import { useGoBack } from "@/hooks/useGoBack";

/** Only for links: `/messages?orderId=123`. The app itself has them ready, see `Messages`. */
export default function MessagesPage() {
  const goBack = useGoBack();
  const { orderId } = useLocalSearchParams<{ orderId?: string }>();
  const { orders, isLoading, isError, refresh } = useCurrentOrders();
  const system = useCustomerFeed(orders);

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
        onLeaveChat={goBack}
        barSides={HEADER_SIDES}
      />
      <PageHeader look="messages" />
    </>
  );
}
