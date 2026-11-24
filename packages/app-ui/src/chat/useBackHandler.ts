import { useEffect, useRef } from "react";
import { BackHandler } from "react-native";

/** The back button of Android leads out of what is open, instead of out of the page. */
export function useBackHandler(isOpen: boolean, onBack: () => void) {
  const latest = useRef(onBack);
  latest.current = onBack;
  useEffect(() => {
    if (!isOpen) return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      latest.current();
      return true;
    });
    return () => subscription.remove();
  }, [isOpen]);
}
