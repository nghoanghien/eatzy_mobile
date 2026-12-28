import type { SessionUser } from "@repo/types/restaurant-contract/contracts";
import { zustandStorage } from "@repo/store";
import { restaurantConfig, restaurantSession } from "@/services/restaurant-api";

/** Who is signed in on this phone, or "1" from a version that did not remember who. Never the token. */
const SIGNED_IN = "eatzy-restaurant-signed-in";

let wasSignedIn = false;
restaurantSession.subscribe(() => {
  const { status, user } = restaurantSession.getSnapshot();
  if (status === "authenticated" && user) zustandStorage.setItem(SIGNED_IN, JSON.stringify(user));
  // A logout counts at once, also when the server never hears of it and the phone still has its cookie. So does a
  // session that the server has ended
  else if (status === "signing-out" || (status === "anonymous" && wasSignedIn)) zustandStorage.removeItem(SIGNED_IN);
  wasSignedIn = status === "authenticated";
});

const readUser = (saved: string): SessionUser | null => {
  try {
    const user = JSON.parse(saved) as Partial<SessionUser> | null;
    return typeof user?.id === "number" && user.role?.name ? (user as SessionUser) : null;
  } catch {
    return null;
  }
};

/**
 * Signs in whoever was signed in when the app was closed. When the phone knows who, nobody waits for the server;
 * otherwise it throws when the server cannot be reached.
 */
export async function restoreSession(): Promise<boolean> {
  const saved = restaurantConfig.isMock ? null : zustandStorage.getItem(SIGNED_IN);
  if (typeof saved !== "string" || !saved) return false;
  const user = readUser(saved);
  if (user) {
    restaurantSession.resume(user);
    return true;
  }
  const isBack = await restaurantSession.restore();
  if (!isBack) zustandStorage.removeItem(SIGNED_IN);
  return isBack;
}
