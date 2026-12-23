import React, { memo, useEffect, useMemo } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import type { InboxItem } from "@repo/types/restaurant-contract/notifications";
import { Bell, DottedText, LoadingSpinner, Pressable } from "@repo/ui";
import { EmptyState } from "../ui/EmptyState";
import { titleOf } from "../inbox/titles";
import { DayLabel, dayLabel } from "./DayLabel";
import type { SystemFeed } from "./system";

interface SystemConversationProps {
  feed: SystemFeed;
  isSettled: boolean;
  /** Kept free above and below, for the name and for the bar that says nobody can write here. */
  top: number;
  bottom: number;
}

const dayOf = (item?: InboxItem) => (item ? new Date(item.createdAt).toDateString() : "");

/** All that Eatzy has said, the newest at the bottom like in any other chat. */
export const SystemConversation = memo(function SystemConversation({
  feed,
  isSettled,
  top,
  bottom,
}: SystemConversationProps) {
  const { items, unread, onSeen, onOpenOrder, loadMore, isLoadingMore } = feed;
  useEffect(() => {
    if (isSettled && unread > 0) onSeen();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each time that new ones are here
  }, [isSettled, unread > 0]);

  const space = useMemo(() => ({ paddingTop: bottom, paddingBottom: top, paddingHorizontal: 12 }), [bottom, top]);
  if (!isSettled) return null;
  return (
    <FlatList
      // Upside down: it opens on the newest one, and older ones come in at its far end
      inverted
      data={items}
      keyExtractor={(item) => String(item.id)}
      renderItem={({ item, index }) => (
        <View className="mb-3">
          {dayOf(items[index + 1]) === dayOf(item) ? null : <DayLabel>{dayLabel(new Date(item.createdAt))}</DayLabel>}
          <Notice item={item} onOpenOrder={onOpenOrder} />
        </View>
      )}
      initialNumToRender={8}
      maxToRenderPerBatch={8}
      windowSize={9}
      onEndReached={loadMore}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={space}
      ListEmptyComponent={
        <EmptyState icon={Bell} title="No messages yet" description="What Eatzy has to tell you will show up here." />
      }
      ListFooterComponent={
        isLoadingMore ? (
          <View className="items-center py-6">
            <LoadingSpinner size={20} color="#9CA3AF" />
          </View>
        ) : null
      }
    />
  );
});

const Notice = memo(function Notice({ item, onOpenOrder }: { item: InboxItem; onOpenOrder?: (id: number) => void }) {
  const { notification, createdAt } = item;
  const { orderId } = notification;
  return (
    <View style={styles.bubble}>
      <Text className="text-[15px] font-bold leading-[21px] tracking-tight text-[#1A1A1A]">
        {titleOf(notification)}
      </Text>
      {notification.message ? (
        <Text className="mt-0.5 text-[15px] leading-[21px] tracking-tight text-gray-700">{notification.message}</Text>
      ) : null}
      <View className="mt-1.5 flex-row items-center justify-between gap-4">
        {orderId && onOpenOrder ? (
          <Pressable onPress={() => onOpenOrder(orderId)} hitSlop={10} accessibilityRole="button">
            <DottedText className="text-[13px] font-bold text-lime-700">{`Order #${orderId}`}</DottedText>
          </Pressable>
        ) : (
          <View />
        )}
        <Text className="text-[11px] font-semibold text-gray-400">
          {new Date(createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  // Like the bubbles of the other one in a chat
  bubble: {
    alignSelf: "flex-start",
    maxWidth: "84%",
    minWidth: 160,
    borderRadius: 24,
    borderBottomLeftRadius: 8,
    borderWidth: 2,
    borderColor: "#FFFFFF",
    backgroundColor: "#FBFCFC",
    paddingHorizontal: 14,
    paddingVertical: 10,
    boxShadow: "0 0 20px rgba(0,0,0,0.12)",
  },
});
