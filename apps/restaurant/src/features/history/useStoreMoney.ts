import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { deliveredBetween } from "@repo/api";
import { useIsPageVisible } from "@repo/app-ui";
import { piecesOf, type MoneyData, type Period } from "@repo/app-ui/money";
import { useRestaurantSession } from "@/features/auth/hooks/useRestaurantSession";
import { restaurantApi, restaurantSession } from "@/services/restaurant-api";
import { cancelled } from "@/services/restaurant-api/errors";
import { reportDays } from "@/services/restaurant-api/reports";

/** The server answers for no more days at once. */
const MOST_DAYS = 31;

/** What the store kept, day by day, and the dishes that it sold in the days that are looked at. */
export function useStoreMoney({ all, shown }: Period): MoneyData {
  const { epoch, status, user } = useRestaurantSession();
  const isEnabled = useIsPageVisible() && status === "authenticated";
  const key = ["auth-restaurant", epoch, user?.id, "money"] as const;
  const common = {
    enabled: isEnabled,
    staleTime: 60_000,
    retry: false as const,
    meta: { persist: false, skipGlobalError: true },
  };
  /** An answer that comes after signing out is thrown away. */
  const mine = <T>(answer: T) => {
    if (restaurantSession.getSnapshot().epoch !== epoch) throw cancelled();
    return answer;
  };
  const revenue = useQuery({
    ...common,
    queryKey: [...key, "days", all.from, all.to],
    queryFn: async ({ signal }) => {
      const rows = await Promise.all(
        piecesOf(all, MOST_DAYS).map(({ from, to }) => restaurantApi.reports.revenue(reportDays(from, to), signal)),
      );
      return mine(rows.flat());
    },
  });
  const orders = useQuery({
    ...common,
    queryKey: [...key, "dishes", shown.from, shown.to],
    queryFn: async ({ signal }) =>
      mine(await deliveredBetween((params) => restaurantApi.orders.list(params, signal), shown)),
  });

  const days = useMemo(
    () =>
      revenue.data?.map(({ date, netRevenue, foodRevenue, commissionAmount, totalOrders }) => ({
        day: date,
        amounts: { net: netRevenue, revenue: foodRevenue, commission: commissionAmount, orders: totalOrders },
        orders: totalOrders,
      })),
    [revenue.data],
  );
  const parts = useMemo(
    () =>
      orders.data?.flatMap(({ orderItems }) =>
        orderItems.map(({ dish, quantity, priceAtPurchase }) => ({
          id: String(dish.id),
          name: dish.name,
          amounts: { sales: priceAtPurchase * quantity },
          count: quantity,
        })),
      ),
    [orders.data],
  );
  return {
    days,
    parts,
    isError: (revenue.isError && !revenue.data) || (orders.isError && !orders.data),
    refresh: () => Promise.all([revenue.refetch(), orders.refetch()]),
  };
}
