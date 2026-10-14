import { useEffect, type PropsWithChildren } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { restaurantSession } from "../../../services/restaurant-api";
import { bindSessionCache } from "../utils/session-cache";

export function RestaurantSessionBoundary({ children }: PropsWithChildren) {
  const client = useQueryClient();
  useEffect(() => bindSessionCache(restaurantSession, client), [client]);
  return children;
}
