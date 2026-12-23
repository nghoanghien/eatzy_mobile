import { AlertSound } from "@repo/lib";
import { RESTAURANT_NEW_ORDER_LOOP_KEY } from "@repo/hooks";

export function silenceRestaurantAlerts() {
  AlertSound.stopLoop(RESTAURANT_NEW_ORDER_LOOP_KEY);
}
