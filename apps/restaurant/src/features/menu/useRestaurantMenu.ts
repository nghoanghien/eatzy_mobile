import { useRef, useState } from "react";
import { onlineManager, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  restaurantApi,
  restaurantSession,
} from "../../services/restaurant-api";
import { cancelled } from "../../services/restaurant-api/errors";
import { RestaurantApiError } from "../../services/restaurant-api/errors";
import { useRestaurantIdentity, useRestaurantSession } from "../auth";
import { createMenuWriteGate } from "./writeGate";

export function useRestaurantMenu(dishId?: number) {
  const session = useRestaurantSession();
  const identity = useRestaurantIdentity();
  const client = useQueryClient();
  const owner = identity.restaurant?.id;
  const prefix = [
    "auth-restaurant",
    session.epoch,
    session.user?.id,
    owner,
    "menu",
  ] as const;
  const current = () => restaurantSession.getSnapshot().epoch === session.epoch;
  const assertCurrent = () => {
    if (!current()) throw cancelled();
  };
  const enabled = session.status === "authenticated" && Boolean(owner);
  const query = useQuery({
    queryKey: [...prefix, "list"],
    enabled,
    retry: false,
    meta: { skipGlobalError: true, persist: false },
    queryFn: async ({ signal }) => {
      assertCurrent();
      const tree = await restaurantApi.menu.mine(signal);
      const categories = tree.dishes.map((category, index) => ({
        id: category.id,
        name: category.name,
        restaurant: { id: tree.id },
        displayOrder: index + 1,
      }));
      const dishes = tree.dishes.flatMap((category) =>
        category.dishes.map((dish) => ({
          ...dish,
          restaurant: { id: tree.id },
          category: { id: category.id, name: category.name },
        })),
      );
      assertCurrent();
      return { categories, dishes };
    },
  });
  const detail = useQuery({
    queryKey: [...prefix, "dish", dishId],
    enabled: enabled && dishId !== undefined,
    retry: false,
    meta: { skipGlobalError: true, persist: false },
    queryFn: async ({ signal }) => {
      assertCurrent();
      const tree = await restaurantApi.menu.mine(signal);
      const dish = tree.dishes
        .flatMap((category) =>
          category.dishes.map((dish) => ({
            ...dish,
            restaurant: { id: tree.id },
            category: { id: category.id, name: category.name },
          })),
        )
        .find((dish) => dish.id === dishId);
      if (!dish) throw new RestaurantApiError("Không tìm thấy món.", 404);
      assertCurrent();
      return dish;
    },
  });
  const gate = useRef({
    epoch: session.epoch,
    run: createMenuWriteGate(current, () => onlineManager.isOnline()),
  });
  if (gate.current.epoch !== session.epoch)
    gate.current = {
      epoch: session.epoch,
      run: createMenuWriteGate(current, () => onlineManager.isOnline()),
    };
  const [pending, setPending] = useState(false);
  // Imperative writes cannot be paused and replayed by an offline mutation cache.
  async function write<T>(
    operation: (guard: () => void) => Promise<T>,
  ): Promise<T> {
    return gate.current.run(
      async (guard) => {
        setPending(true);
        return operation(guard);
      },
      async () => {
        try {
          await client.invalidateQueries({ queryKey: prefix });
        } finally {
          if (current()) setPending(false);
        }
      },
    );
  }
  return {
    owner,
    epoch: session.epoch,
    current,
    query,
    detail,
    pending,
    write,
    isLoading: identity.isLoading || query.isLoading,
    error: identity.error ?? query.error,
    refresh: async () => {
      assertCurrent();
      await identity.refetch();
      assertCurrent();
      await query.refetch();
      if (dishId !== undefined && current()) await detail.refetch();
    },
  };
}
