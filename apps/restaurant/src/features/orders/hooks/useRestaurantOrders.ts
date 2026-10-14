import { useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@repo/ui";
import { getErrorMessage } from "@repo/lib";
import {
  restaurantApi,
  restaurantSession,
} from "../../../services/restaurant-api";
import { useRestaurantSession } from "../../auth/hooks/useRestaurantSession";
import { useRestaurantIdentity } from "../../auth/hooks/useRestaurantIdentity";
import { mapOrderResponseToRestaurantOrder } from "../utils/order.mappers";
import type { OrderCounts } from "../types/order.types";

export const restaurantOrdersKeys = {
  active: (
    epoch: number,
    userId: number | undefined,
    restaurantId: number | undefined,
    filter: string,
  ) =>
    [
      "auth-restaurant",
      epoch,
      userId,
      restaurantId,
      "orders",
      { page: 1, size: 100, filter },
    ] as const,
};
const statusFilter = ["PENDING", "PREPARING", "DRIVER_ASSIGNED", "READY"]
  .map((status) => `orderStatus:'${status}'`)
  .join(" or ");

export function useRestaurantOrders() {
  const client = useQueryClient();
  const session = useRestaurantSession();
  const identity = useRestaurantIdentity();
  const key = restaurantOrdersKeys.active(
    session.epoch,
    session.user?.id,
    identity.restaurant?.id,
    statusFilter,
  );
  const query = useQuery({
    queryKey: key,
    queryFn: async ({ signal }) => {
      const page = await restaurantApi.orders.list(
        { page: 1, size: 100, filter: statusFilter },
        signal,
      );
      return page.result.map(mapOrderResponseToRestaurantOrder);
    },
    enabled: session.status === "authenticated" && Boolean(identity.restaurant),
    staleTime: 0,
    refetchInterval: 5000,
    retry: false,
  });
  const current = () => restaurantSession.getSnapshot().epoch === session.epoch;
  const options = {
    retry: false as const,
    meta: { skipGlobalError: true },
    onSuccess: () => {
      if (current()) void client.invalidateQueries({ queryKey: key });
    },
    onError: (error: Error) => {
      if (current() && error.name !== "CanceledError")
        toast.error(getErrorMessage(error));
    },
  };
  const accept = useMutation({
    ...options,
    mutationFn: (id: string) => restaurantApi.orders.accept(Number(id)),
  });
  const ready = useMutation({
    ...options,
    mutationFn: (id: string) => restaurantApi.orders.ready(Number(id)),
  });
  const reject = useMutation({
    ...options,
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      restaurantApi.orders.reject(Number(id), reason),
  });
  const orders = query.data ?? [];
  const pendingOrders = useMemo(
    () => orders.filter((order) => order.status === "pending"),
    [orders],
  );
  const inProgressOrders = useMemo(
    () => orders.filter((order) => order.status === "in_progress"),
    [orders],
  );
  const waitingDriverOrders = useMemo(
    () => orders.filter((order) => order.status === "waiting_driver"),
    [orders],
  );
  const counts: OrderCounts = {
    pending: pendingOrders.length,
    in_progress: inProgressOrders.length,
    waiting_driver: waitingDriverOrders.length,
    all: orders.length,
  };
  // These callbacks are consumed by the legacy void UI handlers. Mutate handles
  // errors once and never creates an unhandled mutateAsync rejection.
  return {
    orders,
    pendingOrders,
    inProgressOrders,
    waitingDriverOrders,
    counts,
    isLoading: identity.isLoading || query.isLoading,
    isRefetching: query.isRefetching,
    isError: identity.isError || query.isError,
    error: identity.error ?? query.error,
    refetch: async () => {
      await identity.refetch();
      await client.invalidateQueries({ queryKey: key });
    },
    acceptOrder: (id: string) => accept.mutate(id),
    finishCooking: (id: string) => ready.mutate(id),
    rejectOrder: (id: string, reason: string) => reject.mutate({ id, reason }),
    isActionLoading: accept.isPending || ready.isPending || reject.isPending,
  };
}
