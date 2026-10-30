import { useCallback, useRef, useState } from "react";
import type { DriverHistoryOrder } from "@repo/types";
import { MOCK_LINKED_ORDERS } from "../data/mockWalletData";

export interface UseLinkedOrderResult {
  order: DriverHistoryOrder | null;
  isLoading: boolean;
  fetchOrder: (orderId: number) => void;
  refresh: (orderId: number) => Promise<void>;
  clearOrder: () => void;
}

/**
 * Mock order detail fetcher for LinkedOrderView inside TransactionDetailDrawer.
 * Will reuse driver order detail API hook in the integration phase.
 */
export function useLinkedOrder(): UseLinkedOrderResult {
  const [order, setOrder] = useState<DriverHistoryOrder | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const fetchOrder = useCallback((orderId: number) => {
    clearTimer();
    timerRef.current = setTimeout(() => {
      setOrder(MOCK_LINKED_ORDERS[orderId] ?? MOCK_LINKED_ORDERS[1001] ?? null);
      setIsLoading(false);
    }, 260);
  }, []);

  const refresh = useCallback(async (orderId: number) => {
    clearTimer();
    setIsLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 450));
    setOrder(MOCK_LINKED_ORDERS[orderId] ?? MOCK_LINKED_ORDERS[1001] ?? null);
    setIsLoading(false);
  }, []);

  const clearOrder = useCallback(() => {
    clearTimer();
    setOrder(null);
    setIsLoading(false);
  }, []);

  return {
    order,
    isLoading,
    fetchOrder,
    refresh,
    clearOrder,
  };
}
