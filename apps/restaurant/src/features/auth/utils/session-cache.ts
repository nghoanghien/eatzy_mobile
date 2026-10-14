import type { QueryClient } from "@tanstack/react-query";
import type { RestaurantSession } from "../../../services/restaurant-api/session";

// The Restaurant QueryClient is owned by this app, so clearing it does not
// affect another app or the shared persistence/singleton infrastructure.
export function bindSessionCache(
  session: RestaurantSession,
  client: QueryClient,
): () => void {
  return session.onIdentityBoundary(() => {
    void client.cancelQueries();
    client.clear();
  });
}
