import { useQuery } from "@tanstack/react-query";
import {
  restaurantApi,
  restaurantSession,
} from "../../../services/restaurant-api";
import { cancelled } from "../../../services/restaurant-api/errors";
import { useRestaurantSession } from "./useRestaurantSession";

export function useRestaurantIdentity() {
  const session = useRestaurantSession();
  const query = useQuery({
    queryKey: [
      "auth-restaurant",
      session.epoch,
      session.user?.id,
      "my-restaurant",
    ],
    meta: { persist: false, skipGlobalError: true },
    queryFn: async ({ signal }) => {
      if (restaurantSession.getSnapshot().epoch !== session.epoch)
        throw cancelled();
      const data = await restaurantApi.restaurant.getMine(signal);
      if (restaurantSession.getSnapshot().epoch !== session.epoch)
        throw cancelled();
      return data;
    },
    enabled: session.status === "authenticated",
    retry: false,
  });
  // Named one by one: a spread would render every page again whenever a read begins or ends
  return {
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    restaurant: query.data,
    isStoreOpen: query.data?.status === "OPEN",
  };
}
