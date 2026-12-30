import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { deliveredBetween, type LoadOrders } from "@repo/api";
import { useIsPageVisible } from "../ui/pageVisibility";
import { dayOf, isInside, type DayMoney, type MoneyPart } from "./spans";
import type { Period } from "./usePeriod";

/** What a report shows. Nothing of it is there while it loads. */
export interface MoneyData {
  days?: DayMoney[];
  /** Of the days that are looked at. */
  parts?: MoneyPart[];
  isError: boolean;
  refresh: () => Promise<unknown>;
}

interface Order {
  id: number;
  createdAt: string;
}

/**
 * Adds up the delivered orders of one's own. `load` and `partOf` have to stay the same function while nothing changes.
 * `who` keeps the orders of one account from the next one.
 */
export function useOrderMoney<T extends Order>(
  who: number | string | undefined,
  { all, shown }: Period,
  load: LoadOrders<T>,
  /** What an order was worth, and what it belongs to. */
  partOf: (order: T) => Omit<MoneyPart, "count">,
): MoneyData {
  const isVisible = useIsPageVisible();
  const { data, isError, refetch } = useQuery({
    queryKey: ["orders", "money", who, all.from, all.to],
    queryFn: () => deliveredBetween(load, all),
    enabled: isVisible && who !== undefined,
    staleTime: 60_000,
  });
  const orders = useMemo(
    () => data?.map((order) => ({ ...partOf(order), count: 1, day: dayOf(order.createdAt) })),
    [data, partOf],
  );
  const days = useMemo(() => orders?.map(({ day, amounts }) => ({ day, amounts, orders: 1 })), [orders]);
  const parts = useMemo(() => orders?.filter(({ day }) => isInside(day, shown)), [orders, shown]);
  return { days, parts, isError: isError && !data, refresh: refetch };
}
