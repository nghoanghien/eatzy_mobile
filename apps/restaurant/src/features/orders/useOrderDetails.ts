import { useRef, useState } from "react";
import { useItemSheet } from "@repo/app-ui";
import { restaurantApi } from "@/services/restaurant-api";
import { tellFailure } from "@/shared/tell";
import type { RestaurantOrder } from "./types/order.types";
import { mapOrderResponseToRestaurantOrder } from "./utils/order.mappers";

/** The details of an order of which only the number is known: loaded first, then opened. */
export function useOrderDetails() {
  const sheet = useItemSheet<RestaurantOrder>(null, 0);
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const wanted = useRef<number | null>(null);
  const openOrder = async (id: number) => {
    wanted.current = id;
    setLoadingId(id);
    try {
      const order = await restaurantApi.orders.detail(id);
      if (wanted.current === id) sheet.open(mapOrderResponseToRestaurantOrder(order));
    } catch (error) {
      if (wanted.current === id) tellFailure("Could not open the order", error);
    } finally {
      if (wanted.current === id) setLoadingId(null);
    }
  };
  return { sheet, loadingId, openOrder };
}
