import { useIdleReady } from "@repo/app-ui";
import React, { useState } from "react";
import { router } from "expo-router";
import { InboxSheet as InboxView } from "@repo/app-ui/inbox";
import type { InboxItem } from "@/services/restaurant-api/notifications";
import { tellFailure } from "@/shared/tell";
import { INBOX_OVERLAY, inbox, useInboxStore } from "./inboxStore";
import { useRestaurantInbox } from "./useRestaurantInbox";

export function InboxSheet() {
  const isOpen = useInboxStore((s) => s.isOpen);
  const { items, unread, isLoading, hasNextPage, isFetchingNextPage, fetchNextPage, markAllRead, markRead } =
    useRestaurantInbox();
  const [isBusy, setIsBusy] = useState(false);
  const isPrepared = useIdleReady(1800);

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
    <InboxView
      isOpen={isOpen}
      name={INBOX_OVERLAY}
      isPrepared={isPrepared}
      isBlurred
      onClose={inbox.close}
      items={items}
      unread={unread}
      isLoading={isLoading}
      isLoadingMore={isFetchingNextPage}
      onLoadMore={() => {
        if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
      }}
      isMarking={isBusy}
      onReadAll={() => void readAll()}
      onOpen={open}
      emptyText="New orders and messages from Eatzy will show up here."
    />
  );
}
