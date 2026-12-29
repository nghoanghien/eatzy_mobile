import { useMemo } from "react";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { notificationApi } from "@repo/api";
import type { InboxPage } from "@repo/types/restaurant-contract/notifications";

/** Nothing below `auth` is written to the phone's storage. */
export const INBOX_KEY = ["auth", "inbox"] as const;
const EMPTY: InboxPage = { items: [], nextBeforeId: null, hasMore: false };

/** What Eatzy has told whoever is signed in, newest first. */
export function useInbox() {
  const client = useQueryClient();
  const query = useInfiniteQuery({
    queryKey: INBOX_KEY,
    initialPageParam: undefined as number | undefined,
    queryFn: async ({ pageParam }) => {
      const { data } = await notificationApi.list(pageParam);
      // The sample data of some apps has no inbox
      return Array.isArray(data?.items) ? data : EMPTY;
    },
    getNextPageParam: (page) => (page.hasMore ? (page.nextBeforeId ?? undefined) : undefined),
    refetchInterval: 30_000,
    meta: { skipGlobalError: true },
  });
  const items = useMemo(() => {
    const all = query.data?.pages.flatMap((page) => page.items) ?? [];
    // One that came in meanwhile moves the others on to the next page
    return [...new Map(all.map((item) => [item.id, item])).values()];
  }, [query.data]);

  return {
    ...query,
    items,
    unread: items.filter(({ readAt }) => readAt === null).length,
    refresh: () => client.invalidateQueries({ queryKey: INBOX_KEY }),
  };
}
export type Inbox = ReturnType<typeof useInbox>;
