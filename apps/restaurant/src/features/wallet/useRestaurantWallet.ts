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
import type { LedgerParams } from "../../services/restaurant-api/wallet";
import { useRestaurantSession } from "../auth/hooks/useRestaurantSession";
export function useRestaurantWallet(params: LedgerParams) {
  const session = useRestaurantSession(),
    client = useQueryClient();
  const prefix = [
    "auth-restaurant",
    session.epoch,
    session.user?.id,
    "wallet",
  ] as const;
  const current = () => restaurantSession.getSnapshot().epoch === session.epoch;
  const guard = () => {
    if (!current()) throw cancelled();
  };
  const common = {
    enabled: session.status === "authenticated",
    retry: false as const,
    meta: { persist: false, skipGlobalError: true },
  };
  const wallet = useQuery({
    ...common,
    queryKey: [...prefix, "balance"],
    queryFn: async ({ signal }) => {
      guard();
      const result = await restaurantApi.wallet.mine(signal);
      guard();
      return result;
    },
  });
  const ledger = useInfiniteQuery({
    ...common,
    queryKey: [...prefix, "ledger", params],
    initialPageParam: 1,
    queryFn: async ({ pageParam, signal }) => {
      guard();
      const page = await restaurantApi.wallet.transactions(
        { ...params, page: pageParam, size: 20 },
        signal,
      );
      guard();
      return page;
    },
    getNextPageParam: (page) =>
      page.meta.page < page.meta.pages ? page.meta.page + 1 : undefined,
  });
  useFocusEffect(
    useCallback(() => {
      if (
        session.status === "authenticated" &&
        restaurantSession.getSnapshot().epoch === session.epoch
      )
        void client.refetchQueries(
          { queryKey: prefix, type: "active" },
          { cancelRefetch: false },
        );
    }, [client, session.epoch, session.status]),
  );
  return {
    wallet,
    ledger,
    current,
    entries: [
      ...new Map(
        (ledger.data?.pages.flatMap((page) => page.result) ?? []).map((row) => [
          row.id,
          row,
        ]),
      ).values(),
    ],
    total: ledger.data?.pages[0]?.meta.total,
    refresh: () => {
      if (current())
        void client.refetchQueries(
          { queryKey: prefix, type: "active" },
          { cancelRefetch: false },
        );
    },
    loadMore: () => {
      if (current() && !ledger.isFetching && ledger.hasNextPage)
        void ledger.fetchNextPage();
    },
  };
}
