import React, { useEffect, useMemo } from "react";
import { Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { notificationApi } from "@repo/api";
import { MessagesScreen } from "@repo/app-ui/chat";
import { InboxRow, InboxRowShimmer } from "@repo/app-ui/inbox";
import { Pressable } from "@repo/ui";
import { useInbox } from "@/features/inbox/useInbox";
import { openTab } from "@/features/navigation/openTab";
import { useLiveOrders } from "@/features/orders/useLiveOrders";

const leave = () => (router.canGoBack() ? router.back() : router.replace("/home"));

/** The chat with the customer of the order, and what Eatzy has to say: `/messages?orderId=1` opens the chat at once. */
export function MessagesPage() {
  const { orderId } = useLocalSearchParams<{ orderId?: string }>();
  const { active, isLoading, isError, refresh } = useLiveOrders();
  const orders = useMemo(() => (active ? [active] : []), [active]);
  const inbox = useInbox();
  const { items, unread, hasNextPage, isFetchingNextPage, fetchNextPage } = inbox;

  // Seen once the page has been open. They stay green until the driver leaves it
  const hasNew = unread > 0;
  useEffect(() => {
    if (!hasNew) return;
    const reading = notificationApi.markAllRead().catch(() => {});
    return () => void reading.then(inbox.refresh);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each time that new ones are here
  }, [hasNew]);

  return (
    <MessagesScreen
      orders={orders}
      isLoading={isLoading}
      isError={isError}
      onRefresh={() => Promise.all([refresh(), inbox.refresh()])}
      onBack={leave}
      orderId={Number(orderId) || undefined}
      onLeaveChat={leave}
      notices={
        items.length > 0 ? (
          <View className="gap-1.5 px-3 pb-10">
            {items.map((item) => (
              <InboxRow
                key={item.id}
                item={item}
                onPress={({ notification }) => {
                  if (!notification.orderId) return;
                  leave();
                  openTab(notification.orderId === active?.id ? "home" : "history");
                }}
              />
            ))}
            {isFetchingNextPage ? (
              <InboxRowShimmer />
            ) : hasNextPage ? (
              <Pressable
                onPress={() => void fetchNextPage()}
                accessibilityRole="button"
                className="h-11 items-center justify-center rounded-full bg-gray-100 active:scale-[0.98]"
              >
                <Text className="text-[13px] font-bold text-gray-500">Show older ones</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null
      }
    />
  );
}
