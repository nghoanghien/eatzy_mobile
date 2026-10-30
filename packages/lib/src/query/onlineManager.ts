import { NativeModules, Platform } from "react-native";
import { onlineManager, type QueryClient } from "@tanstack/react-query";
import type { NetInfoState } from "@react-native-community/netinfo";
import { isNetInfoOnline } from "./isNetInfoOnline";

export * from "./isNetInfoOnline";

// Module-level flag to guarantee single listener registration across the app lifecycle
let isOnlineListenerAttached = false;
let previousOnlineStatus = true;

/**
 * Binds NetInfo to TanStack Query's onlineManager singleton.
 * Runs exactly ONCE per application lifecycle.
 *
 * Gracefully degrades if @react-native-community/netinfo native module is missing
 * (such as in Expo Go or unlinked builds) by defaulting to online state.
 *
 * @param queryClient Optional QueryClient instance to resume paused mutations on reconnect.
 */
export function setupOnlineManager(queryClient?: QueryClient): void {
  if (isOnlineListenerAttached) {
    return;
  }
  isOnlineListenerAttached = true;

  if (Platform.OS === "web") {
    // In web, TanStack Query defaults to listening to window 'online' / 'offline' events automatically
    return;
  }

  // Safe check for RNCNetInfo native module
  // In Expo Go or custom builds where NetInfo is not compiled natively into the binary,
  // NativeModules.RNCNetInfo is undefined/null.
  // Directly importing @react-native-community/netinfo would trigger an uncaught throw in its nativeInterface.
  const hasNativeNetInfo = Boolean(
    (NativeModules as Record<string, unknown> | undefined)?.RNCNetInfo
  );

  if (!hasNativeNetInfo) {
    if (__DEV__) {
      console.warn(
        "⚠️ [Eatzy Network Warning]: @react-native-community/netinfo native module is not available.\n" +
          "   👉 Defaulting onlineManager to 'online' state.\n" +
          "   👉 For real-time offline detection on physical devices, compile native modules with: npx expo run:android"
      );
    }
    onlineManager.setOnline(true);
    return;
  }

  try {
    // Dynamically require so the module is only evaluated if RNCNetInfo is actually registered
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const NetInfoModule = require("@react-native-community/netinfo");
    const NetInfo = NetInfoModule.default ?? NetInfoModule;

    onlineManager.setEventListener((setOnline) => {
      return NetInfo.addEventListener((state: NetInfoState) => {
        const online = isNetInfoOnline(state);
        setOnline(online);

        // When transitioning from offline -> online: resume paused mutations automatically
        if (online && !previousOnlineStatus && queryClient) {
          queryClient.resumePausedMutations();
        }
        previousOnlineStatus = online;
      });
    });
  } catch (error) {
    if (__DEV__) {
      console.warn("[onlineManager] Failed to bind NetInfo event listener:", error);
    }
    onlineManager.setOnline(true);
  }
}

/**
 * Reset listener registration flag (primarily for test isolation)
 */
export function resetOnlineManagerSetupForTests(): void {
  isOnlineListenerAttached = false;
  previousOnlineStatus = true;
}
