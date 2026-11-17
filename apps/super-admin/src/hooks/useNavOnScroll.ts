import { useCallback, useRef } from "react";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import { useUIStore } from "@/store/uiStore";

/** Hides the bar on the way down and brings it back on the way up. */
export function useNavOnScroll() {
  const lastY = useRef(0);
  return useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    const y = contentOffset.y;
    const step = y - lastY.current;
    if (Math.abs(step) < 3) return;
    lastY.current = y;
    // The bounce at the end is not a way up
    if (y + layoutMeasurement.height > contentSize.height) return;
    useUIStore.getState().setNavVisible(!(step > 0 && y > 20));
  }, []);
}
