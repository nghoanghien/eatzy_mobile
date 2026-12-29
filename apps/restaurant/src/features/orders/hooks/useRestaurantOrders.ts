import { useMemo, useRef } from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient, onlineManager } from "@tanstack/react-query";
import { sileo } from "@repo/app-ui";
import { getErrorMessage } from "@repo/lib";
import { restaurantApi, restaurantSession, RestaurantApiError } from "../../../services/restaurant-api";
import { useRestaurantSession } from "../../auth/hooks/useRestaurantSession";
import { useRestaurantIdentity } from "../../auth/hooks/useRestaurantIdentity";
import { mapOrderResponseToRestaurantOrder } from "../utils/order.mappers";
import { cancelled } from "../../../services/restaurant-api/errors";
import type { OrderCounts } from "../types/order.types";

/** The orders that are still in the store, or on their way out of it. The others are in the history. */
export const IN_KITCHEN = ["PENDING", "PREPARING", "DRIVER_ASSIGNED", "READY"]
  .map((status) => `orderStatus~'${status}'`)
  .join(" or ");

const DONE = {
  accept: { title: "Order confirmed!", description: "Order is now in progress" },
  ready: { title: "Order is ready!", description: "Ready for delivery/pickup" },
  reject: { title: "Order rejected!", description: "Order has been cancelled" },
};

export function useRestaurantOrders(selectedId?: string) {
  const client = useQueryClient();
  const session = useRestaurantSession();
  const identity = useRestaurantIdentity();
  const assertCurrent = () => {
    if (restaurantSession.getSnapshot().epoch !== session.epoch) throw cancelled();
  };
  const prefix = ["auth-restaurant", session.epoch, session.user?.id, identity.restaurant?.id, "kitchen"] as const;
  const query = useInfiniteQuery({
    meta: { skipGlobalError: true, persist: false },
    queryKey: [...prefix, "list"],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => {
      assertCurrent();
      return restaurantApi.orders.list(
        { page: pageParam, size: 100, sort: "createdAt,desc", filter: IN_KITCHEN },
        signal,
      );
    },
    getNextPageParam: (page) => (page.meta.page < page.meta.pages ? page.meta.page + 1 : undefined),
    enabled: session.status === "authenticated" && Boolean(identity.restaurant),
    retry: false,
  });
  const detail = useQuery({
    meta: { skipGlobalError: true, persist: false },
    queryKey: [...prefix, "detail", selectedId],
    queryFn: ({ signal }) => {
      assertCurrent();
      return restaurantApi.orders.detail(Number(selectedId), signal);
    },
    enabled: session.status === "authenticated" && Boolean(identity.restaurant) && Boolean(selectedId),
    retry: false,
  });
  const current = () => restaurantSession.getSnapshot().epoch === session.epoch;
  const locked = useRef(false);
  const mutation = useMutation({
    networkMode: "always",
    retry: false,
    meta: { skipGlobalError: true },
    mutationFn: async (action: { type: "accept" | "ready" | "reject"; id: string; reason?: string }) => {
      assertCurrent();
      if (!onlineManager.isOnline()) throw new RestaurantApiError("You are offline. Nothing was sent.", 0, "OFFLINE");
      if (!/^[1-9]\d*$/.test(action.id) || !Number.isSafeInteger(Number(action.id)))
        throw new RestaurantApiError("The number of the order is not valid.", 400);
      return action.type === "reject"
        ? restaurantApi.orders.reject(Number(action.id), action.reason ?? "")
        : restaurantApi.orders[action.type](Number(action.id));
    },
  });
  const run = async (type: "accept" | "ready" | "reject", id: string, reason?: string): Promise<boolean> => {
    if (locked.current || !current()) return false;
    locked.current = true;
    try {
      const result = await mutation.mutateAsync({ type, id, reason });
      if (!current()) return false;
      client.setQueryData([...prefix, "detail", id], result);
      await client.invalidateQueries({ queryKey: prefix });
      if (current()) sileo.success(DONE[type]);
      return current();
    } catch (error) {
      if (!current() || (error instanceof Error && error.name === "CanceledError")) return false;
      // Read after uncertainty or conflict, never replay the write.
      try {
        const latest = await restaurantApi.orders.detail(Number(id));
        if (current()) client.setQueryData([...prefix, "detail", id], latest);
      } catch {
        /* The list/detail error state remains visible when reconciliation also fails. */
      }
      if (!current()) return false;
      await client.invalidateQueries({ queryKey: prefix });
      if (current())
        sileo.error({
          title: "Order status error",
          description:
            error instanceof RestaurantApiError && error.status === 409
              ? "This order has changed in the meantime. Here is how it is now."
              : error instanceof RestaurantApiError && ["ETIMEDOUT", "ERR_NETWORK"].includes(error.code ?? "")
                ? "No answer from the server. Check the order before you try again."
                : getErrorMessage(error),
        });
      return false;
    } finally {
      locked.current = false;
    }
  };
  // The same objects until something is new: the rows are only drawn again for that
  const { orders, pendingOrders, inProgressOrders, waitingDriverOrders, otherOrders } = useMemo(() => {
    const all = [
      ...new Map((query.data?.pages.flatMap((page) => page.result) ?? []).map((order) => [order.id, order])).values(),
    ].map(mapOrderResponseToRestaurantOrder);
    return {
      orders: all,
      pendingOrders: all.filter((order) => order.status === "pending"),
      inProgressOrders: all.filter((order) => order.status === "in_progress"),
      waitingDriverOrders: all.filter((order) => order.status === "waiting_driver"),
      otherOrders: all.filter((order) => !["pending", "in_progress", "waiting_driver"].includes(order.status)),
    };
  }, [query.data]);
  const counts: OrderCounts = {
    pending: pendingOrders.length,
    in_progress: inProgressOrders.length,
    waiting_driver: waitingDriverOrders.length,
    all: orders.length,
  };
  return {
    firstPageOrders: query.data?.pages[0]?.result,
    orders,
    pendingOrders,
    inProgressOrders,
    waitingDriverOrders,
    otherOrders,
    counts,
    total: query.data?.pages[0]?.meta.total,
    selectedOrder: detail.data ? mapOrderResponseToRestaurantOrder(detail.data) : null,
    detailError: detail.error,
    detailLoading: detail.isLoading,
    isLoading: identity.isLoading || query.isLoading,
    isError: identity.isError || query.isError,
    error: identity.error ?? query.error,
    hasNextPage: query.hasNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
    loadMore: () => {
      if (!query.isFetching && query.hasNextPage) void query.fetchNextPage();
    },
    refetch: async () => {
      await identity.refetch();
      if (!current()) return;
      await query.refetch();
      if (current() && selectedId) await detail.refetch();
    },
    acceptOrder: (id: string) => run("accept", id),
    finishCooking: (id: string) => run("ready", id),
    rejectOrder: (id: string, reason: string) => run("reject", id, reason),
    isActionLoading: mutation.isPending,
  };
}
