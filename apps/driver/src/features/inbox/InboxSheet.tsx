import React, { useEffect } from "react";
import { Text, View } from "react-native";
import { router } from "expo-router";
import { notificationApi } from "@repo/api";
import { useUnreadMessageCount } from "@repo/app-ui/chat";
import { InboxSheet as InboxView } from "@repo/app-ui/inbox";
import { ChevronRight, MessageCircle, Pressable } from "@repo/ui";
import { openTab } from "@/features/navigation/openTab";
import { useLiveOrders } from "@/features/orders/useLiveOrders";
import { useInbox, useInboxStore } from "./useInbox";

const close = () => useInboxStore.setState({ isOpen: false });

/** The notifications, and the way to the messages. Opening it reads them all. */
export function InboxSheet() {
  const isOpen = useInboxStore((s) => s.isOpen);
  const { items, unread, isPending, isError, hasNextPage, isFetchingNextPage, fetchNextPage, refresh } = useInbox();
  const { active } = useLiveOrders();

  // They stay green for as long as it is open
  useEffect(() => {
    if (!isOpen || unread === 0) return;
    const reading = notificationApi.markAllRead().catch(() => {});
    return () => void reading.then(refresh);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each time that it opens
  }, [isOpen]);

  return (
    <InboxView
      isOpen={isOpen}
      onClose={close}
      items={items}
      unread={0}
      isLoading={isPending}
      isError={isError}
      isLoadingMore={isFetchingNextPage}
      onLoadMore={() => {
        if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
      }}
      isMarking={false}
      onReadAll={() => {}}
      onOpen={({ notification: { orderId } }) => {
        if (!orderId) return;
        close();
        openTab(orderId === active?.id ? "home" : "history");
      }}
      emptyText="New orders and messages from Eatzy will show up here."
      header={<MessagesRow />}
    />
  );
}

function MessagesRow() {
  const unread = useUnreadMessageCount();
  return (
    <Pressable
      onPress={() => {
        close();
        router.push("/messages");
      }}
      accessibilityRole="button"
      className="mb-2 flex-row items-center gap-3 rounded-[28px] bg-[#1A1A1A] p-4 active:scale-[0.98]"
    >
      <View className="h-10 w-10 items-center justify-center rounded-2xl bg-white/10">
        <MessageCircle size={18} color="#FFFFFF" />
      </View>
      <View className="flex-1">
        <Text className="text-sm font-bold text-white">Messages</Text>
        <Text className="text-[13px] font-medium text-white/60">
          {unread > 0 ? `${unread} unread from your customer` : "Chat with the customer of your order"}
        </Text>
      </View>
      {unread > 0 ? (
        <View className="h-6 min-w-[24px] items-center justify-center rounded-full bg-lime-400 px-1.5">
          <Text className="text-xs font-black text-black">{unread}</Text>
        </View>
      ) : (
        <ChevronRight size={18} color="rgba(255,255,255,0.5)" />
      )}
    </Pressable>
  );
}
