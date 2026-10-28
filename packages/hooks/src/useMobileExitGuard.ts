import { useEffect, useRef } from "react";
import { BackHandler, ToastAndroid, Platform } from "react-native";

export function useMobileExitGuard(enabled: boolean = true) {
  const lastPressRef = useRef<number>(0);

  useEffect(() => {
    if (!enabled || Platform.OS !== "android") return;

    const onBackPress = () => {
      const now = Date.now();
      if (now - lastPressRef.current < 2000) {
        BackHandler.exitApp();
        return true;
      }
      lastPressRef.current = now;
      ToastAndroid.show("Nhấn lần nữa để thoát ứng dụng", ToastAndroid.SHORT);
      return true;
    };

    const subscription = BackHandler.addEventListener("hardwareBackPress", onBackPress);
    return () => subscription.remove();
  }, [enabled]);
}
