import { useMemo } from "react";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { create } from "zustand";
import { notificationApi } from "@repo/api";

export const INBOX_KEY = ["auth", "driver-inbox"] as const;

export const useInboxStore = create<{ isOpen: boolean }>(() => ({ isOpen: false }));

export function useInbox() {
  const client = useQueryClient();
  const query = useInfiniteQuery({
    queryKey: INBOX_KEY,
    initialPageParam: undefined as number | undefined,
    queryFn: async ({ pageParam }) =>
      (await notificationApi.list(pageParam)).data ?? { items: [], nextBeforeId: null, hasMore: false },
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
