import { useMemo } from "react";
import { useStoreAccess } from "@/features/auth/hooks/useStoreAccess";
import type { StoreRight } from "@/services/restaurant-api/staff";
import { TABS, type TabId } from "./tabs";

/** The others are open to everybody at the store. */
const NEEDS: Partial<Record<TabId, StoreRight>> = {
  history: "HANDLE_ORDERS",
  reviews: "VIEW_INSIGHTS",
  store: "MANAGE_STORE",
  reports: "VIEW_INSIGHTS",
  advisor: "VIEW_INSIGHTS",
  inventory: "MANAGE_STOCK",
  wallet: "USE_WALLET",
};

/** The pages of the person who is signed in. */
export function useStoreTabs() {
  const { may } = useStoreAccess();
  return useMemo(
    () =>
      TABS.filter(({ id }) => {
        const right = NEEDS[id];
        return !right || may(right);
      }),
    [may],
  );
}
