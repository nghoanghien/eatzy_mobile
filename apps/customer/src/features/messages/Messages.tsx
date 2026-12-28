import React, { memo, useMemo } from "react";
import { View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { FirstOpen, useIsTablet } from "@repo/app-ui";
import {
  MessagesLayer,
  MessagesScreen,
  closeMessages,
  openMessages,
  useMessagesStore,
  useSystemFeed,
} from "@repo/app-ui/chat";
import { BarActionsContext, type BarActions } from "@/features/navigation/barActions";
import { PageHeader } from "@/features/navigation/components/TabletHeader";
import { useCurrentOrders } from "@/features/orders/hooks/useCurrentOrders";
import { useUIStore } from "@/store/uiStore";

/** The back button with the logo, and the current orders, see `PageHeader`. */
export const HEADER_SIDES: [number, number] = [190, 200];

/** From a card with an order. The drawer it is in may be open over the messages, or below them. */
export function openOrderChat(orderId: number) {
  const isBelow = useMessagesStore.getState().isOpen;
  openMessages(orderId);
  if (isBelow) useUIStore.getState().setOrdersDrawerOpen(false);
}

function Screen() {
  const isTablet = useIsTablet();
  const isOpen = useMessagesStore((s) => s.isOpen);
  const orderId = useMessagesStore((s) => s.orderId);
  const { orders, isLoading, isError, refresh } = useCurrentOrders();
  const system = useSystemFeed();
  return (
    <>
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
        barSides={HEADER_SIDES}
      />
      {isTablet ? <PageHeader look="messages" /> : null}
    </>
  );
}

/** The messages, see `MessagesLayer`. */
export const Messages = memo(function Messages({ bar }: { bar: BarActions }) {
  const isOpen = useMessagesStore((s) => s.isOpen);
  const actions = useMemo<BarActions>(
    () => ({
      ...bar,
      onBackPress: closeMessages,
      onLogoPress: () => {
        closeMessages();
        useUIStore.getState().setOrdersDrawerOpen(false);
        bar.onLogoPress();
      },
      onOrdersPress: () => (useUIStore.getState().isOrdersDrawerOpen ? closeMessages() : bar.onOrdersPress()),
    }),
    [bar],
  );
  return (
    <>
      {isOpen && <StatusBar style="dark" animated />}
      <MessagesLayer>
        <BarActionsContext.Provider value={actions}>
          <View className="flex-1 bg-[#F7F7F7]">
            <FirstOpen>
              <Screen />
            </FirstOpen>
          </View>
        </BarActionsContext.Provider>
      </MessagesLayer>
    </>
  );
});
