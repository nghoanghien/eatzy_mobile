import React, { useEffect } from "react";
import { Text, View } from "react-native";
import { notificationApi } from "@repo/api";
import type { InboxItem } from "@repo/types/restaurant-contract/notifications";
import { Pressable } from "@repo/ui";
import { InboxRow, InboxRowShimmer } from "./InboxSheet";
import type { Inbox } from "./useInbox";

/** The inbox as `notices` of the messages page, for as long as that is open. `null` when there is nothing. */
export function useInboxNotices(inbox: Inbox, onPress: (item: InboxItem) => void) {
  const { items, unread, hasNextPage, isFetchingNextPage, fetchNextPage, refresh } = inbox;

  // Seen once the page has been open. They stay green until the page is left
  const hasNew = unread > 0;
  useEffect(() => {
    if (!hasNew) return;
    const reading = notificationApi.markAllRead().catch(() => {});
    return () => void reading.then(refresh);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each time that new ones are here
  }, [hasNew]);

  if (items.length === 0) return null;
  return (
    <View className="gap-1.5 px-3 pb-10">
      {items.map((item) => (
        <InboxRow key={item.id} item={item} onPress={onPress} />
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
  );
}
