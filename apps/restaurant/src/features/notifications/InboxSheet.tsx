import React, { useState } from "react";
import { FlatList, Text, View } from "react-native";
import { router } from "expo-router";
import { AppModal, EmptyState, ShimmerBox } from "@repo/app-ui";
import { Pill, RoundButton, SheetHeader, ago } from "@repo/app-ui/kit";
import { Bell, CheckCheck, LoadingSpinner, Pressable, ShoppingBag, Star, Wallet, type LucideIcon } from "@repo/ui";
import type { InboxItem } from "@/services/restaurant-api/notifications";
import { tellFailure } from "@/shared/tell";
import { inbox, useInboxStore } from "./inboxStore";
import { useRestaurantInbox } from "./useRestaurantInbox";

const iconOf = ({ type, orderId }: InboxItem["notification"]): LucideIcon =>
  /REVIEW/i.test(type) ? Star : /WALLET|PAYMENT|TRANSACTION/i.test(type) ? Wallet : orderId ? ShoppingBag : Bell;

const TITLES: Record<string, string> = {
  NEW_ORDER: "New order",
  ORDER_UPDATE: "Order update",
  ORDER_ASSIGNED: "Driver assigned",
  SYSTEM: "From Eatzy",
};
const titleOf = ({ title, type }: InboxItem["notification"]) => title || TITLES[type] || "Notification";

export function InboxSheet() {
  const isOpen = useInboxStore((s) => s.isOpen);
  const { items, unread, isLoading, hasNextPage, isFetchingNextPage, fetchNextPage, markAllRead, markRead } =
    useRestaurantInbox();
  const [isBusy, setIsBusy] = useState(false);

  const readAll = async () => {
    setIsBusy(true);
    try {
      await markAllRead();
    } catch (error) {
      tellFailure("Could not mark them as read", error);
    } finally {
      setIsBusy(false);
    }
  };
  const open = (item: InboxItem) => {
    if (item.readAt === null) markRead(item.id).catch(() => {});
    const { orderId } = item.notification;
    if (orderId === undefined) return;
    inbox.close();
    router.navigate({ pathname: "/orders", params: { orderId: String(orderId), at: String(Date.now()) } });
  };

  return (
    <AppModal visible={isOpen} onClose={inbox.close} height="88%">
      <SheetHeader
        title="Notifications"
        icon={Bell}
        aside={
          unread > 0 ? (
            <RoundButton icon={CheckCheck} label="Mark all as read" isBusy={isBusy} onPress={() => void readAll()} />
          ) : null
        }
        onClose={inbox.close}
      />
      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => <InboxRow item={item} onPress={open} />}
        showsVerticalScrollIndicator={false}
        contentContainerClassName="p-3 pb-8 gap-2"
        onEndReached={() => {
          if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
        }}
        ListEmptyComponent={
          isLoading ? (
            <View className="gap-2">
              {Array.from({ length: 6 }, (_, i) => (
                <ShimmerBox key={i} tone="gray100" className="h-[84px] rounded-[28px]" />
              ))}
            </View>
          ) : (
            <EmptyState
              className="py-20"
              icon={Bell}
              title="No notifications yet"
              description="New orders and messages from Eatzy will show up here."
            />
          )
        }
        ListFooterComponent={
          isFetchingNextPage ? (
            <View className="items-center py-4">
              <LoadingSpinner size={22} color="#78C841" />
            </View>
          ) : null
        }
      />
    </AppModal>
  );
}

function InboxRow({ item, onPress }: { item: InboxItem; onPress: (item: InboxItem) => void }) {
  const { notification, readAt, createdAt } = item;
  const Icon = iconOf(notification);
  const isNew = readAt === null;
  return (
    <Pressable
      onPress={() => onPress(item)}
      accessibilityRole="button"
      className={`flex-row items-start gap-3 rounded-[28px] border p-4 active:scale-[0.98] ${
        isNew ? "border-lime-200 bg-lime-50" : "border-gray-100 bg-white"
      }`}
    >
      <View className={`h-10 w-10 items-center justify-center rounded-2xl ${isNew ? "bg-lime-500" : "bg-gray-100"}`}>
        <Icon size={18} color={isNew ? "#FFFFFF" : "#6B7280"} />
      </View>
      <View className="flex-1 gap-0.5">
        <View className="flex-row items-center justify-between gap-2">
          <Text numberOfLines={1} className="flex-1 text-sm font-bold text-[#1A1A1A]">
            {titleOf(notification)}
          </Text>
          <Text className="text-[11px] font-semibold text-gray-400">{ago(createdAt)}</Text>
        </View>
        <Text className="text-[13px] font-medium leading-[19px] text-gray-500">{notification.message}</Text>
        {notification.orderId ? (
          <View className="mt-1.5">
            <Pill label={`Order #${notification.orderId}`} tone="blue" />
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}
