import { useEffect, useState } from "react";
import { Animated } from "react-native";
import { tabTarget } from "./tabTarget";

/**
 * 1 while `tab` is the page on screen, otherwise 0: for what belongs to a tab but is drawn outside of it. It changes
 * in the same frame as the page. `isHidden` is for everything else that can cover the tab.
 */
export function useTabShown(tab: string, isHidden = false) {
  const [shown] = useState(() => new Animated.Value(!isHidden && tabTarget.get() === tab ? 1 : 0));
  useEffect(() => {
    const show = (target: string) =>
      Animated.timing(shown, {
        toValue: !isHidden && target === tab ? 1 : 0,
        duration: 0,
        useNativeDriver: true,
      }).start();
    show(tabTarget.get());
    return tabTarget.subscribe(show);
  }, [isHidden, shown, tab]);
  return shown;
}
