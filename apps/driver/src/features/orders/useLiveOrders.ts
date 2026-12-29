import { useCallback, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isMockModeEnabled, orderApi } from "@repo/api";
import { useSocket } from "@repo/socket";
import type { OrderResponse } from "@repo/types";
import { useDriverStatus } from "@/features/online/useDriverStatus";
import { LIVE_FILTER, sortOut } from "./driverOrder";

export const LIVE_KEY = ["order-offers", "my-offers"] as const;
const NONE: OrderResponse[] = [];

/** Throws when the server does not answer. */
export const fetchLiveOrders = async () =>
  (await orderApi.getMyDriverOrders({ filter: LIVE_FILTER, page: 1, size: 20 })).data?.result ?? [];

/** The order on offer and the one being driven. The live connection tells of a change; asking again is the safety net. */
export function useLiveOrders() {
  const client = useQueryClient();
  const { isOnline } = useDriverStatus();
  const { connected } = useSocket();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: LIVE_KEY,
    queryFn: fetchLiveOrders,
    enabled: isOnline,
    refetchInterval: isMockModeEnabled() ? 1_500 : connected ? 30_000 : 5_000,
    meta: { skipGlobalError: true },
  });
  const orders = isOnline ? (data ?? NONE) : NONE;
  const { active, offer } = useMemo(() => sortOut(orders), [orders]);
  const refresh = useCallback(() => client.invalidateQueries({ queryKey: LIVE_KEY }), [client]);
  return { active, offer, isLoading: isOnline && isPending, isError, refetch, refresh };
}
