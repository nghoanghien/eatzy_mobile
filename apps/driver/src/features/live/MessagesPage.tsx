import React, { memo, useCallback, useMemo } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { MessagesLayer, MessagesScreen, closeMessages, useMessagesStore, useSystemFeed } from "@repo/app-ui/chat";
import { useInbox } from "@repo/app-ui/inbox";
import { openTab } from "@/features/navigation/openTab";
import { useLiveOrders } from "@/features/orders/useLiveOrders";

const leave = () => (router.canGoBack() ? router.back() : router.replace("/home"));

interface MessagesProps {
  orderId?: number;
  isAway?: boolean;
  onLeave: () => void;
}

/** The chat with the customer of the order, and what Eatzy has to say. */
function Messages({ orderId, isAway, onLeave }: MessagesProps) {
  const { active, isLoading, isError, refresh } = useLiveOrders();
  const orders = useMemo(() => (active ? [active] : []), [active]);
  const activeId = active?.id;
  const openOrder = useCallback(
    (id: number) => {
      onLeave();
      openTab(id === activeId ? "home" : "history");
    },
    [activeId, onLeave],
  );
  const system = useSystemFeed(useInbox(), openOrder);

  return (
    <MessagesScreen
      orders={orders}
      isLoading={isLoading}
      isError={isError}
      onRefresh={() => Promise.all([refresh(), system.refresh()])}
      onBack={onLeave}
      orderId={orderId}
      onLeaveChat={onLeave}
      system={system}
      isAway={isAway}
    />
  );
}

/** Only for links: `/messages?orderId=1` opens the chat at once. */
export function MessagesPage() {
  const { orderId } = useLocalSearchParams<{ orderId?: string }>();
  return <Messages orderId={Number(orderId) || undefined} onLeave={leave} />;
}

function PreparedMessages() {
  const isOpen = useMessagesStore((s) => s.isOpen);
  const orderId = useMessagesStore((s) => s.orderId);
  return <Messages orderId={orderId} isAway={!isOpen} onLeave={closeMessages} />;
}

/** The app itself has them ready, see `MessagesLayer`. */
export const LiveMessages = memo(function LiveMessages() {
  return (
    <MessagesLayer>
      <PreparedMessages />
    </MessagesLayer>
  );
});
