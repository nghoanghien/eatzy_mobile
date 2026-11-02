import { useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { haptic, toast } from "@repo/ui";
import { orderApi } from "@repo/api";
import { mapOrderResponseToRestaurantOrder } from "../utils/order.mappers";
import type { RestaurantOrder, OrderCounts } from "../types/order.types";

/**
 * Standard TanStack Query keys for restaurant active orders cache
 */
export const restaurantOrdersKeys = {
  all: ["orders", "my-restaurant"] as const,
  active: () => [...restaurantOrdersKeys.all, "active"] as const,
};

// Active order statuses for restaurant kitchen coordinator
const ACTIVE_ORDER_STATUSES = [
  "PENDING",
  "PLACED",
  "PREPARING",
  "DRIVER_ASSIGNED",
  "READY",
  "PICKED",
];

export interface UseRestaurantOrdersResult {
  orders: RestaurantOrder[];
  pendingOrders: RestaurantOrder[];
  inProgressOrders: RestaurantOrder[];
  waitingDriverOrders: RestaurantOrder[];
  counts: OrderCounts;
  isLoading: boolean;
  isRefetching: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => Promise<any>;
  acceptOrder: (orderId: string) => Promise<void>;
  finishCooking: (orderId: string) => Promise<void>;
  rejectOrder: (orderId: string, reason: string) => Promise<void>;
  isActionLoading: boolean;
}

/**
 * Hook to manage active orders for the current restaurant owner
 * Uses TanStack Query for cache invalidation, live polling, and mutation tracking.
 * All data (whether live API or centralized mockDb) is routed through orderApi.
 */
export function useRestaurantOrders(): UseRestaurantOrdersResult {
  const queryClient = useQueryClient();

  // Filter for active operational statuses
  const statusFilter = useMemo(
    () => ACTIVE_ORDER_STATUSES.map((s) => `orderStatus~'${s}'`).join(" or "),
    []
  );

  // 1. Fetch active orders from orderApi with automatic background sync (5s interval)
  const query = useQuery({
    queryKey: restaurantOrdersKeys.active(),
    queryFn: async () => {
      const response = await orderApi.getMyRestaurantOrders({
        filter: statusFilter,
        size: 100,
      });

      if (response?.data?.result && Array.isArray(response.data.result)) {
        return response.data.result.map(mapOrderResponseToRestaurantOrder);
      }
      return [];
    },
    staleTime: 0,
    refetchInterval: 5000,
  });

  const orders = query.data || [];

  // 2. Mutations with cache invalidation
  const acceptMutation = useMutation({
    mutationFn: async (orderId: string) => {
      const numericId = Number(orderId.replace(/\D/g, "")) || Number(orderId);
      return orderApi.acceptOrder(numericId);
    },
    onSuccess: (_, orderId) => {
      haptic.success();
      queryClient.invalidateQueries({ queryKey: restaurantOrdersKeys.all });
      toast.success("Đã xác nhận đơn hàng!", {
        description: `Đơn #${orderId} đã chuyển sang chế biến.`,
      });
    },
    onError: (err: any) => {
      haptic.warning();
      toast.error("Không thể xác nhận đơn", {
        description: err?.message || "Vui lòng thử lại sau.",
      });
    },
  });

  const readyMutation = useMutation({
    mutationFn: async (orderId: string) => {
      const numericId = Number(orderId.replace(/\D/g, "")) || Number(orderId);
      return orderApi.markOrderAsReady(numericId);
    },
    onSuccess: (_, orderId) => {
      haptic.success();
      queryClient.invalidateQueries({ queryKey: restaurantOrdersKeys.all });
      toast.success("Món đã hoàn thành!", {
        description: `Đơn #${orderId} sẵn sàng cho tài xế nhận giao.`,
      });
    },
    onError: (err: any) => {
      haptic.warning();
      toast.error("Không thể cập nhật xong món", {
        description: err?.message || "Vui lòng thử lại sau.",
      });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ orderId, reason }: { orderId: string; reason: string }) => {
      const numericId = Number(orderId.replace(/\D/g, "")) || Number(orderId);
      return orderApi.rejectOrderByRestaurant(numericId, reason);
    },
    onSuccess: (_, { reason }) => {
      haptic.warning();
      queryClient.invalidateQueries({ queryKey: restaurantOrdersKeys.all });
      toast.error("Đã từ chối đơn hàng", {
        description: `Lý do: ${reason}`,
      });
    },
    onError: (err: any) => {
      haptic.warning();
      toast.error("Không thể từ chối đơn", {
        description: err?.message || "Vui lòng thử lại sau.",
      });
    },
  });

  // Categorize orders by operational status
  const pendingOrders = useMemo(
    () => orders.filter((o) => o.status === "pending"),
    [orders]
  );
  const inProgressOrders = useMemo(
    () => orders.filter((o) => o.status === "in_progress"),
    [orders]
  );
  const waitingDriverOrders = useMemo(
    () => orders.filter((o) => o.status === "waiting_driver"),
    [orders]
  );

  // Live order counts
  const counts: OrderCounts = useMemo(
    () => ({
      pending: pendingOrders.length,
      in_progress: inProgressOrders.length,
      waiting_driver: waitingDriverOrders.length,
      all: orders.length,
    }),
    [pendingOrders.length, inProgressOrders.length, waitingDriverOrders.length, orders.length]
  );

  return {
    orders,
    pendingOrders,
    inProgressOrders,
    waitingDriverOrders,
    counts,
    isLoading: query.isLoading,
    isRefetching: query.isRefetching,
    isError: query.isError,
    error: query.error as Error | null,
    refetch: query.refetch,
    acceptOrder: async (orderId: string) => {
      await acceptMutation.mutateAsync(orderId);
    },
    finishCooking: async (orderId: string) => {
      await readyMutation.mutateAsync(orderId);
    },
    rejectOrder: async (orderId: string, reason: string) => {
      await rejectMutation.mutateAsync({ orderId, reason });
    },
    isActionLoading:
      acceptMutation.isPending || readyMutation.isPending || rejectMutation.isPending,
  };
}
