import { RestaurantApiError } from "../../services/restaurant-api/errors";
import { cancelled } from "../../services/restaurant-api/errors";
export function createMenuWriteGate(current: () => boolean, online: () => boolean) {
  let locked = false;
  const guard = () => {
    if (!current()) throw cancelled();
    if (!online()) throw new RestaurantApiError("You are offline. Nothing was sent.", 0, "OFFLINE");
  };
  return async <T>(operation: (guard: () => void) => Promise<T>, reconcile: () => Promise<unknown>) => {
    guard();
    if (locked) throw new RestaurantApiError("The last change is still being saved.", 409);
    locked = true;
    try {
      const result = await operation(guard);
      if (!current()) throw cancelled();
      return result;
    } finally {
      try {
        if (current()) await reconcile();
      } finally {
        locked = false;
      }
    }
  };
}
export function uncertainWrite(error: unknown): boolean {
  return error instanceof RestaurantApiError && ["ETIMEDOUT", "ERR_NETWORK"].includes(error.code ?? "");
}
