import { useCallback, useState } from "react";
import type { WalletResponse } from "@repo/types";
import { MOCK_DRIVER_WALLET } from "../data/mockWalletData";

export interface UseWalletResult {
  wallet: WalletResponse | null;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
  refresh: () => Promise<void>;
}

/**
 * Driver wallet balance hook (mock data).
 * Will wire to `GET /api/v1/wallets/my-wallet` during API integration.
 */
export function useWallet(): UseWalletResult {
  const [wallet, setWallet] = useState<WalletResponse>(MOCK_DRIVER_WALLET);
  const [isLoading, setIsLoading] = useState(false);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 450));
    setWallet({ ...MOCK_DRIVER_WALLET });
    setIsLoading(false);
  }, []);

  const refetch = useCallback(() => {
    void refresh();
  }, [refresh]);

  return {
    wallet,
    isLoading,
    isError: false,
    error: null,
    refetch,
    refresh,
  };
}
