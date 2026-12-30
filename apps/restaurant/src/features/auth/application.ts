import type { QueryFunctionContext } from "@tanstack/react-query";
import { restaurantApi, restaurantSession } from "@/services/restaurant-api";
import { cancelled } from "@/services/restaurant-api/errors";
import { isUndecided } from "@/services/restaurant-api/store";

/** The store of who is signed in, or `null` as long as they have none. */
export const applicationQuery = (epoch: number, userId?: number) => ({
  queryKey: ["auth-restaurant", epoch, userId, "application"] as const,
  queryFn: async ({ signal }: Pick<QueryFunctionContext, "signal">) => {
    const store = await restaurantApi.application.mine(signal);
    if (restaurantSession.getSnapshot().epoch !== epoch) throw cancelled();
    return store;
  },
  staleTime: 0,
  meta: { persist: false, skipGlobalError: true },
});

/** How long the first page may wait for the server. */
const PATIENCE_MS = 6_000;

/**
 * Where somebody belongs after signing in: at their store, or at what they still have to do to open one. Without an
 * answer that is the store, which asks again by itself.
 */
export async function firstPage(): Promise<"/orders" | "/application" | "/pending-review"> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const store = await Promise.race([
      restaurantApi.application.mine(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("The server is slow")), PATIENCE_MS);
      }),
    ]);
    if (!store) return "/application";
    return isUndecided(store) ? "/pending-review" : "/orders";
  } catch {
    return "/orders";
  } finally {
    clearTimeout(timer);
  }
}
