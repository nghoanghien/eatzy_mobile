import { useQuery } from "@tanstack/react-query";
import { restaurantApi } from "../../../services/restaurant-api";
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
    queryFn: ({ signal }) => restaurantApi.restaurant.getMine(signal),
    enabled: session.status === "authenticated",
    retry: false,
  });
  return {
    ...query,
    restaurant: query.data,
    isStoreOpen: query.data?.status === "OPEN",
  };
}
