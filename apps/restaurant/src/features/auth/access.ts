import type { QueryFunctionContext } from "@tanstack/react-query";
import { zustandStorage } from "@repo/store";
import { restaurantApi, restaurantConfig, restaurantSession, RestaurantApiError } from "@/services/restaurant-api";
import { cancelled } from "@/services/restaurant-api/errors";
import { decodeStoreAccess, STORE_RIGHTS, type StoreAccess, type StoreRole } from "@/services/restaurant-api/staff";

export const ROLES: Record<StoreRole, { label: string; does: string }> = {
  OWNER: { label: "Owner", does: "Everything, with the wallet and the staff" },
  MANAGER: { label: "Manager", does: "Orders, menu, stock, shifts, reports and reviews" },
  CASHIER: { label: "Cashier", does: "Confirms orders and hands them over" },
  KITCHEN: { label: "Kitchen", does: "Cooks the orders and looks after the stock" },
};

/** What somebody could do last time: the app opens with their pages before the server has answered. */
const KEPT = "eatzy-restaurant-access";

function keptAccess(userId?: number): StoreAccess | undefined {
  if (restaurantConfig.isMock || !userId) return undefined;
  try {
    const saved = JSON.parse(String(zustandStorage.getItem(KEPT))) as { userId?: number; access?: unknown } | null;
    return saved?.userId === userId ? decodeStoreAccess(saved.access) : undefined;
  } catch {
    return undefined;
  }
}

/** Somebody whose store was open on this phone before. */
export const wasAtWork = (userId?: number) => !!keptAccess(userId);

export async function readAccess(signal?: AbortSignal): Promise<StoreAccess> {
  try {
    return await restaurantApi.staff.access(signal);
  } catch (error) {
    // A server from before there was staff: only owners have an account there
    if (!(error instanceof RestaurantApiError) || error.status !== 404) throw error;
    const { id } = await restaurantApi.restaurant.getMine(signal);
    return { restaurantId: id, role: "OWNER", rights: [...STORE_RIGHTS] };
  }
}

export const accessQuery = (epoch: number, userId?: number) => ({
  queryKey: ["auth-restaurant", epoch, userId, "access"] as const,
  queryFn: async ({ signal }: Pick<QueryFunctionContext, "signal">) => {
    const access = await readAccess(signal);
    if (restaurantSession.getSnapshot().epoch !== epoch) throw cancelled();
    if (!restaurantConfig.isMock) zustandStorage.setItem(KEPT, JSON.stringify({ userId, access }));
    return access;
  },
  initialData: () => keptAccess(userId),
  initialDataUpdatedAt: 0,
  staleTime: 60_000,
  retry: false,
  meta: { persist: false, skipGlobalError: true },
});
