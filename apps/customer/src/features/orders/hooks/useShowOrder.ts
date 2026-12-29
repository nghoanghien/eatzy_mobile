import { useCallback } from "react";
import { closeMessages } from "@repo/app-ui/chat";
import type { OrderResponse } from "@repo/types";
import { useGoTab } from "@/hooks/useGoHome";
import { useUIStore } from "@/store/uiStore";
import { openOrders } from "../openOrders";

/** Leads to an order from a notice about it: among the current ones, or in the history once it is over. */
export function useShowOrder() {
  const goTab = useGoTab();
  return useCallback(
    (orderId: number, current: OrderResponse[]) => {
      closeMessages();
      if (current.some(({ id }) => id === orderId)) return openOrders(orderId);
      useUIStore.getState().setOrdersDrawerOpen(false);
      goTab("/order-history");
    },
    [goTab],
  );
}
