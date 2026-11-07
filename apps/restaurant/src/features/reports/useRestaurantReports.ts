import { useCallback } from "react";
import { useFocusEffect } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  restaurantApi,
  restaurantSession,
} from "../../services/restaurant-api";
import type { ReportPeriod } from "../../services/restaurant-api/reports";
import { cancelled } from "../../services/restaurant-api/errors";
import { useRestaurantSession } from "../auth/hooks/useRestaurantSession";
import { useRestaurantIdentity } from "../auth/hooks/useRestaurantIdentity";
export type ReportTab = "full" | "revenue" | "orders" | "menu" | "reviews";
export function useRestaurantReports(tab: ReportTab, period: ReportPeriod) {
  const session = useRestaurantSession(),
    identity = useRestaurantIdentity(),
    client = useQueryClient();
  const owner = identity.restaurant?.id;
  const prefix = [
    "auth-restaurant",
    session.epoch,
    session.user?.id,
    owner,
    "reports",
  ] as const;
  const enabled = session.status === "authenticated" && Boolean(owner);
  const current = () => restaurantSession.getSnapshot().epoch === session.epoch;
  const read = async <T>(fn: () => Promise<T>) => {
    if (!current()) throw cancelled();
    const data = await fn();
    if (!current()) throw cancelled();
    return data;
  };
  const common = {
    retry: false as const,
    meta: { persist: false, skipGlobalError: true },
  };
  const full = useQuery({
    ...common,
    queryKey: [...prefix, "full", period],
    enabled: enabled && tab === "full",
    queryFn: ({ signal }) =>
      read(() => restaurantApi.reports.full(period, signal)),
  });
  const revenue = useQuery({
    ...common,
    queryKey: [...prefix, "revenue", period],
    enabled: enabled && tab === "revenue",
    queryFn: ({ signal }) =>
      read(() => restaurantApi.reports.revenue(period, signal)),
  });
  const orders = useQuery({
    ...common,
    queryKey: [...prefix, "orders", period],
    enabled: enabled && tab === "orders",
    queryFn: ({ signal }) =>
      read(() => restaurantApi.reports.orders(period, signal)),
  });
  const menu = useQuery({
    ...common,
    queryKey: [...prefix, "menu"],
    enabled: enabled && tab === "menu",
    queryFn: ({ signal }) => read(() => restaurantApi.reports.menu(signal)),
  });
  const reviews = useQuery({
    ...common,
    queryKey: [...prefix, "reviews"],
    enabled: enabled && tab === "reviews",
    queryFn: ({ signal }) => read(() => restaurantApi.reviews.summary(signal)),
  });
  const active = { full, revenue, orders, menu, reviews }[tab];
  useFocusEffect(
    useCallback(() => {
      if (enabled && restaurantSession.getSnapshot().epoch === session.epoch)
        void client.refetchQueries(
          { queryKey: [...prefix, tab], type: "active" },
          { cancelRefetch: false },
        );
    }, [client, enabled, session.epoch, owner, tab]),
  );
  return {
    full,
    revenue,
    orders,
    menu,
    reviews,
    active,
    current,
    epoch: session.epoch,
    error: identity.error ?? active.error,
    isLoading: identity.isLoading || active.isLoading,
    refresh: async () => {
      if (!current()) return;
      await identity.refetch();
      if (current())
        await client.refetchQueries(
          { queryKey: [...prefix, tab], type: "active" },
          { cancelRefetch: false },
        );
    },
  };
}
