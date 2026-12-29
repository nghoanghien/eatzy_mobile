import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import type { StoreRight } from "@/services/restaurant-api/staff";
import { accessQuery } from "../access";
import { useRestaurantSession } from "./useRestaurantSession";

/** What the person who is signed in can do at the store. The server checks it again with every request. */
export function useStoreAccess() {
  const { epoch, status, user } = useRestaurantSession();
  const { data, isError, refetch } = useQuery({ ...accessQuery(epoch, user?.id), enabled: status === "authenticated" });
  const may = useCallback((right: StoreRight) => !!data?.rights.includes(right), [data]);
  return { role: data?.role, isKnown: !!data, isError, refetch, may };
}
