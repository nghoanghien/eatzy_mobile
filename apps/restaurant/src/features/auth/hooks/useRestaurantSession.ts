import { useSyncExternalStore } from "react";
import { restaurantSession } from "../../../services/restaurant-api";

export function useRestaurantSession() {
  return useSyncExternalStore(
    restaurantSession.subscribe,
    restaurantSession.getSnapshot,
    restaurantSession.getSnapshot,
  );
}
