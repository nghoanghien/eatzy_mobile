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
    // Must stay a literal `require`: Metro only bundles modules whose name it can read here
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const rn = require("react-native") as typeof import("react-native");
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
