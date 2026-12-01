import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import {
  restaurantApi,
  restaurantSession,
} from "../../services/restaurant-api";
import { cancelled } from "../../services/restaurant-api/errors";
import { flattenInbox } from "../../services/restaurant-api/notifications";
import { useRestaurantSession } from "../auth";

export function useRestaurantInbox() {
  const { epoch, user, status } = useRestaurantSession();
  const client = useQueryClient();
  const key = ["auth-restaurant", epoch, user?.id, "inbox"] as const;
  const current = () => restaurantSession.getSnapshot().epoch === epoch;
  const available = restaurantApi.capabilities.inbox;
  const query = useInfiniteQuery({
    queryKey: key,
    meta: { persist: false, skipGlobalError: true },
    initialPageParam: undefined as number | undefined,
    queryFn: ({ pageParam, signal }) => {
      if (!current()) throw cancelled();
      return restaurantApi.notifications.list(pageParam, 50, signal);
    },
    getNextPageParam: (page) =>
      page.hasMore ? (page.nextBeforeId ?? undefined) : undefined,
    enabled: available && status === "authenticated",
    retry: false,
  });
  const items = available ? flattenInbox(query.data?.pages ?? []) : [];
  // Named one by one: a spread would render this again whenever a read begins or ends
  return {
    isLoading: query.isLoading,
    hasNextPage: query.hasNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
    fetchNextPage: query.fetchNextPage,
    available,
    items,
    current,
    unread: items.filter((item) => item.readAt === null).length,
    markAllRead: async () => {
      if (!current()) throw cancelled();
      await restaurantApi.notifications.markAllRead();
      if (!current()) throw cancelled();
      await client.invalidateQueries({ queryKey: key, exact: true });
    },
    markRead: async (id: number) => {
      if (!current()) throw cancelled();
      await restaurantApi.notifications.markRead(id);
      if (!current()) throw cancelled();
      await client.invalidateQueries({ queryKey: key, exact: true });
    },
  };
}
