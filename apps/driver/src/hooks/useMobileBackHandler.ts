import { useEffect, useRef } from "react";
import { BackHandler } from "react-native";

/**
 * Android hardware-back handler for overlays/modals/sub-views.
 * While `isOpen` is true the back button calls `onBack` instead of navigating away
 * (native counterpart of the web hook that pushes a history entry).
 */
export function useMobileBackHandler(isOpen: boolean, onBack: () => void) {
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  useEffect(() => {
    if (!isOpen) return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      onBackRef.current();
      return true;
    });
    return () => subscription.remove();
  }, [isOpen]);
}
