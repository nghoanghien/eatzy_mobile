import type { RestaurantSession } from "../../services/restaurant-api/session";
export async function logoutAtEpoch(
  session: RestaurantSession,
  epoch: number,
): Promise<boolean> {
  const current = session.getSnapshot();
  if (current.epoch !== epoch || current.status !== "authenticated")
    return false;
  await session.logout();
  return true;
}
