import { useEffect, useState } from "react";
import { Animated, Easing } from "react-native";
import { useUIStore } from "@/store/uiStore";

/**
 * 0 while the global header is shown, 1 while it is hidden. It listens to the store by itself, so that the header
 * starts to move at once and not after the page around it has been rendered again.
 */
export function useHeaderShift(duration: number) {
  const [hiddenBy] = useState(() => new Animated.Value(useUIStore.getState().isHeaderVisible ? 0 : 1));
  useEffect(() => {
    const slide = (isVisible: boolean) =>
      Animated.timing(hiddenBy, {
        toValue: isVisible ? 0 : 1,
        duration,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }).start();
    let wasVisible = useUIStore.getState().isHeaderVisible;
    slide(wasVisible);
    return useUIStore.subscribe(({ isHeaderVisible }) => {
      if (isHeaderVisible === wasVisible) return;
      wasVisible = isHeaderVisible;
      slide(isHeaderVisible);
    });
  }, [duration, hiddenBy]);
  return hiddenBy;
}
