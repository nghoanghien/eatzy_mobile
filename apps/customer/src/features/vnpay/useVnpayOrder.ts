import { useEffect } from "react";
import { AppState } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { orderApi } from "@repo/api";
import type { OrderResponse } from "@repo/types";
import { awaitsVnpay } from "@/features/bank-transfer/awaitsTransfer";
import { CURRENT_KEY } from "@/features/orders/hooks/useCurrentOrders";

const LOOK_MS = 3000;
const QUIET = { skipGlobalError: true };

/** An order that is being paid, looked at again until the backend has heard from VNPay. */
export function useVnpayOrder(placed: OrderResponse | null, isOpen: boolean): OrderResponse | null {
  const client = useQueryClient();
  const { data, refetch } = useQuery({
    queryKey: ["payment", "vnpay", placed?.id],
    queryFn: async () => (await orderApi.getOrderById(placed!.id)).data ?? null,
    enabled: isOpen && !!placed,
    staleTime: 0,
    retry: false,
    refetchInterval: ({ state }) => (!state.data || awaitsVnpay(state.data) ? LOOK_MS : false),
    meta: QUIET,
  });

  // Back from the app of the bank
  useEffect(() => {
    if (!isOpen) return;
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") void refetch();
    });
    return () => listener.remove();
  }, [isOpen, refetch]);

  const order = data ?? placed;
  const isSettled = !!order && !awaitsVnpay(order);
  useEffect(() => {
    if (isSettled) void client.invalidateQueries({ queryKey: CURRENT_KEY });
  }, [client, isSettled]);
  return order;
}
