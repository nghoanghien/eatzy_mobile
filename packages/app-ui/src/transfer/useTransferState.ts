import { useEffect } from "react";
import { AppState } from "react-native";
import { useQuery, type QueryKey } from "@tanstack/react-query";
import type { TransferState } from "@repo/types";

const LOOK_MS = 3000;
const QUIET = { skipGlobalError: true };

/** What has to be paid, looked at again until the money is there. */
export function useTransferState<T extends TransferState>(
  key: QueryKey,
  load: () => Promise<T | null | undefined>,
  isOn: boolean,
): T | null {
  const { data, refetch } = useQuery({
    queryKey: key,
    queryFn: async () => (await load()) ?? null,
    enabled: isOn,
    staleTime: 0,
    retry: false,
    // Also after an error: in the first moment the payment is not set up yet
    refetchInterval: ({ state }) => (!state.data || state.data.status === "WAITING_PAYMENT" ? LOOK_MS : false),
    meta: QUIET,
  });

  // Back from the app of the bank
  useEffect(() => {
    if (!isOn) return;
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") void refetch();
    });
    return () => listener.remove();
  }, [isOn, refetch]);

  return (data as T | null | undefined) ?? null;
}
