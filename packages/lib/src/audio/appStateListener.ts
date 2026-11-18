import { AlertSound } from "./AlertSound";

/**
 * Register AppState listener to automatically pause loop alerts when app enters background,
 * and resume eligible alerts when returning to foreground.
 */
let isSubscribed = false;
let unsubscribeFn: (() => void) | null = null;

export function registerAudioAppStateListener(): () => void {
  if (isSubscribed) {
    return unsubscribeFn ?? (() => {});
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const rn: typeof import("react-native") = require("react-native");
    if (!rn?.AppState?.addEventListener) {
      return () => {};
    }

    const sub = rn.AppState.addEventListener("change", (nextState: string) => {
      if (nextState === "background" || nextState === "inactive") {
        AlertSound.handleAppBackground();
      } else if (nextState === "active") {
        AlertSound.handleAppForeground();
      }
    });

    isSubscribed = true;
    unsubscribeFn = () => {
      sub?.remove?.();
      isSubscribed = false;
      unsubscribeFn = null;
    };

    return unsubscribeFn;
  } catch {
    return () => {};
  }
}
