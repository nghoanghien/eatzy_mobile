import { useCallback, useEffect, useMemo, useState } from "react";
import {
  isWalletCreditType,
  isWalletDebitType,
  type DriverWalletTransaction,
} from "@repo/types";
import { MOCK_WALLET_TRANSACTIONS } from "../data/mockWalletData";

export type WalletFilterType = "ALL" | "IN" | "OUT";

export interface UseWalletTransactionsParams {
  type?: WalletFilterType;
  search?: string;
}

export interface UseWalletTransactionsResult {
  transactions: DriverWalletTransaction[];
  isLoading: boolean;
  isFetchingNextPage: boolean;
  hasNextPage: boolean;
  fetchNextPage: () => void;
  error: Error | null;
  refetch: () => void;
  refresh: () => Promise<void>;
  total: number;
}

const PAGE_SIZE = 6;

/**
 * Driver wallet transactions hook (mock data with pagination).
 * Will wire to `GET /api/v1/wallet-transactions/my-transactions` during API integration.
 */
export function useWalletTransactions(
  params?: UseWalletTransactionsParams
): UseWalletTransactionsResult {
  const filterType = params?.type ?? "ALL";
  const search = params?.search?.trim().toLowerCase() ?? "";

  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingNextPage, setIsFetchingNextPage] = useState(false);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [filterType, search]);

  const filteredAll = useMemo(() => {
    return MOCK_WALLET_TRANSACTIONS.filter((tx) => {
      if (filterType === "IN" && !isWalletCreditType(tx.type)) return false;
      if (filterType === "OUT" && !isWalletDebitType(tx.type)) return false;
      if (search && !tx.description.toLowerCase().includes(search)) return false;
      return true;
    });
  }, [filterType, search]);

  const transactions = useMemo(
    () => filteredAll.slice(0, visibleCount),
    [filteredAll, visibleCount]
  );

  const hasNextPage = visibleCount < filteredAll.length;

  const fetchNextPage = useCallback(() => {
    if (!hasNextPage || isFetchingNextPage || isLoading) return;
    setIsFetchingNextPage(true);
    setTimeout(() => {
      setVisibleCount((prev) => prev + PAGE_SIZE);
      setIsFetchingNextPage(false);
    }, 350);
  }, [hasNextPage, isFetchingNextPage, isLoading]);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 450));
    setVisibleCount(PAGE_SIZE);
    setIsLoading(false);
  }, []);

  const refetch = useCallback(() => {
    void refresh();
  }, [refresh]);

  return {
    transactions,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    error: null,
    refetch,
    refresh,
    total: filteredAll.length,
  };
}
