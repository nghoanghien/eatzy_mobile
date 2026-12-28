import React, { memo, useCallback, useRef, type ReactNode } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import type { InboxItem } from "@repo/types/restaurant-contract/notifications";
import { Bell, CheckCheck, Pressable, ShoppingBag, Star, Wallet, type LucideIcon } from "@repo/ui";
import { AppModal, EmptyState, FirstOpen, ShimmerBox } from "..";
import { Pill, RoundButton, SheetHeader, ago } from "../kit";
import { titleOf } from "./titles";

export * from "./useInbox";

const iconOf = ({ type, orderId }: InboxItem["notification"]): LucideIcon =>
  /REVIEW/i.test(type) ? Star : /WALLET|PAYMENT|TRANSACTION/i.test(type) ? Wallet : orderId ? ShoppingBag : Bell;

interface InboxSheetProps {
  isOpen: boolean;
  /** For `tellOverlay`, so that the sheet moves at the tap. */
  name?: string;
  /** Built before it is opened. */
  isPrepared?: boolean;
  onClose: () => void;
  items: InboxItem[];
  unread: number;
  isLoading: boolean;
  isError?: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => void;
  isMarking: boolean;
  onReadAll: () => void;
  onOpen: (item: InboxItem) => void;
  /** Said while there is nothing. */
  emptyText: string;
  /** The page behind it goes out of focus. */
  isBlurred?: boolean;
  /** Above the first one. */
  header?: ReactNode;
}

/** The notifications, newest first; the new ones have a dot. */
export function InboxSheet(props: InboxSheetProps) {
  const {
    isOpen,
    onClose,
    items,
    unread,
    isLoading,
    isError,
    isLoadingMore,
    onLoadMore,
    isMarking,
    onReadAll,
    onOpen,
  } = props;
  // The rows stay as they are whenever the page around them renders
  const latest = useRef(onOpen);
  latest.current = onOpen;
  const open = useCallback((item: InboxItem) => latest.current(item), []);
  const renderItem = useCallback(({ item }: { item: InboxItem }) => <InboxRow item={item} onPress={open} />, [open]);
  return (
    <AppModal
      visible={isOpen}
      name={props.name}
      keepMounted={props.isPrepared}
      onClose={onClose}
      height="88%"
      isBlurred={props.isBlurred}
    >
      <SheetHeader
        title="Notifications"
        icon={Bell}
        aside={
          unread > 0 ? (
            <RoundButton icon={CheckCheck} label="Mark all as read" isBusy={isMarking} onPress={onReadAll} />
          ) : null
        }
        onClose={onClose}
      />
      <FirstOpen>
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          initialNumToRender={7}
          maxToRenderPerBatch={5}
          windowSize={7}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.list}
          onEndReached={onLoadMore}
          ListHeaderComponent={props.header ? <>{props.header}</> : null}
          ListEmptyComponent={
            isLoading ? (
              <View className="gap-2">
                {Array.from({ length: 6 }, (_, i) => (
                  <InboxRowShimmer key={i} />
                ))}
              </View>
            ) : (
              <EmptyState
                className="py-20"
                icon={Bell}
                title={isError ? "Could not load the notifications" : "No notifications yet"}
                description={isError ? "Check your connection and open them again." : props.emptyText}
              />
            )
          }
          ListFooterComponent={isLoadingMore ? <InboxRowShimmer /> : null}
        />
      </FirstOpen>
    </AppModal>
  );
}

export const InboxRowShimmer = () => (
  <View className="flex-row items-start gap-3 rounded-[28px] bg-gray-200/50 p-4">
    <ShimmerBox className="h-10 w-10 rounded-2xl" />
    <View className="flex-1 gap-2">
      <ShimmerBox className="h-4 w-32 rounded-md" />
      <ShimmerBox tone="gray100" className="h-3 w-full rounded-md" />
      <ShimmerBox tone="gray100" className="h-3 w-3/5 rounded-md" />
    </View>
  </View>
);

interface InboxRowProps {
  item: InboxItem;
  onPress: (item: InboxItem) => void;
}

export const InboxRow = memo(function InboxRow({ item, onPress }: InboxRowProps) {
  const { notification, readAt, createdAt } = item;
  const Icon = iconOf(notification);
  const isNew = readAt === null;
  return (
    <Pressable
      onPress={() => onPress(item)}
      accessibilityRole="button"
      className="flex-row items-start gap-3 rounded-[28px] bg-gray-200/50 p-4 active:scale-[0.98]"
    >
      <View className="h-10 w-10 items-center justify-center rounded-2xl bg-white">
        <Icon size={18} color="#6B7280" />
      </View>
      <View className="flex-1 gap-0.5">
        <View className="flex-row items-center justify-between gap-2">
          <Text numberOfLines={1} className="flex-1 text-sm font-bold text-[#1A1A1A]">
            {titleOf(notification)}
          </Text>
          <Text className="text-[11px] font-semibold text-gray-500">{ago(createdAt)}</Text>
          {isNew ? <View className="h-2 w-2 rounded-full bg-lime-500" /> : null}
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
});

const styles = StyleSheet.create({ list: { padding: 12, paddingBottom: 32, gap: 6 } });
