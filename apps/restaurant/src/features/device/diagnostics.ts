import { Dimensions, Platform } from "react-native";
import {
  EATZY_STORE_ID,
  EATZY_QUERY_ID,
  isNativeMMKVActive,
  useAppSettingsStore,
} from "@repo/store";

// Explicit development inspection only. Never expose credentials or persisted
// account/query contents while checking native storage and device settings.
export function installRestaurantDeviceDiagnostics() {
  if (!__DEV__) return;
  Object.assign(globalThis, {
    __EATZY_RESTAURANT_DEVICE__: () => {
      const settings = useAppSettingsStore.getState();
      return {
        platform: Platform.OS,
        window: Dimensions.get("window"),
        storage: {
          settings: isNativeMMKVActive(EATZY_STORE_ID),
          query: isNativeMMKVActive(EATZY_QUERY_ID),
        },
        settings: {
          soundEnabled: settings.soundEnabled,
          soundVolume: settings.soundVolume,
          hapticsEnabled: settings.hapticsEnabled,
          keepAwakeWhenOnline: settings.keepAwakeWhenOnline,
        },
      };
    },
  });
}
