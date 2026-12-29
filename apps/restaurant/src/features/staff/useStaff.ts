import { restaurantApi } from "@/services/restaurant-api";
import { useAreaQuery, useAreaWrite, useStoreArea } from "../sync/useStoreArea";

/** Who works in the app of this store. Nothing is asked for before somebody looks. */
export function useStaff(isSeen: boolean) {
  const area = useStoreArea("staff");
  const query = useAreaQuery(area, "list", (signal) => restaurantApi.staff.list(signal), {
    isWanted: isSeen,
    staleTime: 60_000,
  });
  return { staff: query.data, isError: query.isError, refresh: query.refetch, write: useAreaWrite(area) };
}

export type StaffWrite = ReturnType<typeof useStaff>["write"];
