import { zustandStorage } from "@repo/store";
import { restaurantConfig, restaurantSession } from "@/services/restaurant-api";

/** Whether somebody is signed in on this phone. Who it is, only the server says. */
const SIGNED_IN = "eatzy-restaurant-signed-in";
const forget = () => zustandStorage.removeItem(SIGNED_IN);

// A logout counts at once, also when the server never hears of it and the phone still has its cookie
restaurantSession.subscribe(() => {
  const { status } = restaurantSession.getSnapshot();
  if (status === "authenticated") zustandStorage.setItem(SIGNED_IN, "1");
  else if (status === "signing-out") forget();
});

/** Signs in whoever was signed in when the app was closed. It throws when the server cannot be reached. */
export async function restoreSession(): Promise<boolean> {
  if (restaurantConfig.isMock || !zustandStorage.getItem(SIGNED_IN)) return false;
  const isBack = await restaurantSession.restore();
  if (!isBack) forget();
  return isBack;
}
