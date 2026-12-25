import { useEffect, useRef } from "react";
import { BackHandler, ToastAndroid, Platform } from "react-native";

/** Double back to exit. `onFirstPress` replaces the system toast with the app's own message. */
export function useMobileExitGuard(enabled: boolean = true, onFirstPress?: () => void) {
  const lastPressRef = useRef<number>(0);
  const onFirstPressRef = useRef(onFirstPress);
  onFirstPressRef.current = onFirstPress;

  useEffect(() => {
    if (!enabled || Platform.OS !== "android") return;

    const onBackPress = () => {
      const now = Date.now();
      if (now - lastPressRef.current < 2000) {
        BackHandler.exitApp();
        return true;
      }
      lastPressRef.current = now;
      if (onFirstPressRef.current) onFirstPressRef.current();
      else ToastAndroid.show("Nhấn lần nữa để thoát ứng dụng", ToastAndroid.SHORT);
      return true;
    };

    const subscription = BackHandler.addEventListener("hardwareBackPress", onBackPress);
    return () => subscription.remove();
  }, [enabled]);
}
