import { useCallback } from "react";
import { useFocusEffect } from "expo-router";
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  restaurantApi,
  restaurantSession,
} from "../../services/restaurant-api";
import { cancelled } from "../../services/restaurant-api/errors";
import { useRestaurantIdentity, useRestaurantSession } from "../auth";
import { useFocusedReads } from "../sync/useFocusedReads";
export function useRestaurantHistory(
  filter?: string,
  selected?: number,
  revision = 0,
) {
  const session = useRestaurantSession();
  const identity = useRestaurantIdentity();
  const client = useQueryClient();
  const owner = identity.restaurant?.id;
  const prefix = [
    "auth-restaurant",
    session.epoch,
    session.user?.id,
    owner,
    "history",
  ] as const;
  const current = () => restaurantSession.getSnapshot().epoch === session.epoch;
  const guard = () => {
    if (!current()) throw cancelled();
  };
  const enabled = session.status === "authenticated" && Boolean(owner);
  const query = useInfiniteQuery({
    queryKey: [...prefix, "list", filter ?? "", revision],
    enabled,
    retry: false,
    initialPageParam: 1,
    meta: { skipGlobalError: true, persist: false },
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    queryFn: async ({ pageParam, signal }) => {
      guard();
      const page = await restaurantApi.orders.list(
        { page: pageParam, size: 20, sort: "createdAt,desc", filter },
        signal,
      );
      guard();
      return page;
    },
    getNextPageParam: (page) =>
      page.meta.page < page.meta.pages ? page.meta.page + 1 : undefined,
  });
  const detailKey = [...prefix, "detail", selected] as const;
  const detail = useQuery({
    queryKey: detailKey,
    enabled: enabled && selected !== undefined,
    retry: false,
    meta: { skipGlobalError: true, persist: false },
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    queryFn: async ({ signal }) => {
      guard();
      const order = await restaurantApi.orders.detail(selected!, signal);
      guard();
      return order;
    },
  });
  useFocusEffect(
    useCallback(() => {
      if (enabled && restaurantSession.getSnapshot().epoch === session.epoch)
        void client.refetchQueries(
          { queryKey: prefix, type: "active" },
          { cancelRefetch: false },
        );
    }, [client, enabled, session.epoch, owner]),
  );
  useFocusedReads(
    enabled && selected !== undefined,
    session.epoch,
    async () => {
      if (current())
        await client.refetchQueries(
          { queryKey: detailKey, exact: true, type: "active" },
          { cancelRefetch: false },
        );
    },
  );
  const refresh = async () => {
    if (!current()) return;
    await identity.refetch();
    if (current())
      await client.refetchQueries(
        { queryKey: prefix, type: "active" },
        { cancelRefetch: false },
      );
  };
  return {
    query,
    detail,
    refresh,
    error: identity.error ?? query.error,
    isLoading: identity.isLoading || query.isLoading,
    orders: [
      ...new Map(
        (query.data?.pages.flatMap((page) => page.result) ?? []).map(
          (order) => [order.id, order],
        ),
      ).values(),
    ],
    total: query.data?.pages[0]?.meta.total,
    loadMore: () => {
      if (current() && !query.isFetching && query.hasNextPage)
        void query.fetchNextPage();
    },
  };
}
