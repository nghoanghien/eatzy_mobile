import { useMemo } from "react";
import type { InboxItem } from "@repo/types/restaurant-contract/notifications";
import { notificationApi } from "@repo/api";
import { titleOf } from "../inbox/titles";
import type { Inbox } from "../inbox/useInbox";
import type { ChatSession } from "./types";

/** What Eatzy itself has to say, as one conversation that nobody can answer. */
export interface SystemFeed {
  /** Newest first. */
  items: InboxItem[];
  unread: number;
  isLoadingMore: boolean;
  loadMore: () => void;
  /** They are on the screen. */
  onSeen: () => void;
  refresh: () => Promise<unknown>;
  /** Goes to the order that one of them is about. */
  onOpenOrder?: (orderId: number) => void;
}

const SYSTEM_ID = "system";

const timeOf = (iso: string) => {
  const at = new Date(iso);
  return at.toDateString() === new Date().toDateString()
    ? at.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : at.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

/** Its row in the list of chats. None before the first message. */
export function sessionOf(feed: SystemFeed | undefined): ChatSession | null {
  const newest = feed?.items[0];
  if (!feed || !newest) return null;
  return {
    id: SYSTEM_ID,
    type: "system",
    partnerName: "Eatzy",
    lastMessage: newest.notification.message || titleOf(newest.notification),
    lastMessageTime: timeOf(newest.createdAt),
    unreadCount: feed.unread,
    isVerified: true,
  };
}

/** For the page with the messages of an app. */
export function useSystemFeed(inbox: Inbox, onOpenOrder?: (orderId: number) => void): SystemFeed {
  const { items, unread, hasNextPage, isFetchingNextPage, fetchNextPage, refresh } = inbox;
  return useMemo(
    () => ({
      items,
      unread,
      isLoadingMore: isFetchingNextPage,
      loadMore: () => {
        if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
      },
      onSeen: () => {
        if (unread > 0) notificationApi.markAllRead().then(refresh, () => {});
      },
      refresh,
      onOpenOrder,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `refresh` does the same each time
    [fetchNextPage, hasNextPage, isFetchingNextPage, items, onOpenOrder, unread],
  );
}
