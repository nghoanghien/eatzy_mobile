import { useRef, useState } from "react";
import { onlineManager, useQuery, useQueryClient } from "@tanstack/react-query";
import { restaurantApi, restaurantSession, RestaurantApiError } from "../../services/restaurant-api";
import { cancelled } from "../../services/restaurant-api/errors";
import { useRestaurantIdentity, useRestaurantSession } from "../auth";

export function useRestaurantMenu(dishId?: number) {
  const session = useRestaurantSession();
  const identity = useRestaurantIdentity();
  const client = useQueryClient();
  const owner = identity.restaurant?.id;
  const prefix = ["auth-restaurant", session.epoch, session.user?.id, owner, "menu"] as const;
  const current = () => restaurantSession.getSnapshot().epoch === session.epoch;
  const assertCurrent = () => { if (!current()) throw cancelled(); };
  const enabled = session.status === "authenticated" && Boolean(owner);
  const query = useQuery({ queryKey: [...prefix, "list"], enabled, retry: false,
    meta: { skipGlobalError: true, persist: false },
    queryFn: async ({ signal }) => {
      assertCurrent();
      const [categories, dishes] = await Promise.all([restaurantApi.menu.categories(owner!, signal), restaurantApi.menu.dishes(owner!, signal)]);
      assertCurrent();
      return { categories, dishes };
    },
  });
  const detail = useQuery({ queryKey: [...prefix, "dish", dishId], enabled: enabled && dishId !== undefined, retry: false,
    meta: { skipGlobalError: true, persist: false },
    queryFn: async ({ signal }) => { assertCurrent(); const dish = await restaurantApi.menu.dish(dishId!, signal); assertCurrent(); return dish; },
  });
  const lock = useRef(false);
  const [pending, setPending] = useState(false);
  // Imperative writes cannot be paused and replayed by an offline mutation cache.
  async function write<T>(operation: (guard: () => void) => Promise<T>): Promise<T> {
    assertCurrent();
    if (lock.current) throw new RestaurantApiError("Đang xử lý thao tác trước.", 409);
    const guard = () => {
      assertCurrent();
      if (!onlineManager.isOnline()) throw new RestaurantApiError("Đang ngoại tuyến. Chưa gửi thao tác.", 0, "ERR_NETWORK");
    };
    guard();
    lock.current = true; setPending(true);
    try { const result = await operation(guard); assertCurrent(); return result; }
    finally {
      if (current()) { await client.invalidateQueries({ queryKey: prefix }); if (current()) setPending(false); }
      lock.current = false;
    }
  }
  return { owner, epoch: session.epoch, current, query, detail, pending, write,
    isLoading: identity.isLoading || query.isLoading,
    error: identity.error ?? query.error,
    refresh: async () => { assertCurrent(); await identity.refetch(); assertCurrent(); await query.refetch(); if (dishId !== undefined && current()) await detail.refetch(); },
  };
}
