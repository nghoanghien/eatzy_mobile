import { Platform } from "react-native";
import { onlineManager, type QueryClient } from "@tanstack/react-query";
import NetInfo from "@react-native-community/netinfo";
import { isNetInfoOnline } from "./isNetInfoOnline";

export * from "./isNetInfoOnline";

// Module-level flag to guarantee single listener registration across the app lifecycle
let isOnlineListenerAttached = false;
let previousOnlineStatus = true;

/**
 * Binds NetInfo to TanStack Query's onlineManager singleton.
 * Runs exactly ONCE per application lifecycle.
 *
 * @param queryClient Optional QueryClient instance to resume paused mutations on reconnect.
 */
export function setupOnlineManager(queryClient?: QueryClient): void {
  if (isOnlineListenerAttached) {
    return;
  }
  isOnlineListenerAttached = true;

  if (Platform.OS !== "web") {
    onlineManager.setEventListener((setOnline) => {
      return NetInfo.addEventListener((state) => {
        const online = isNetInfoOnline(state);
        setOnline(online);

        // When transitioning from offline -> online: resume paused mutations automatically
        if (online && !previousOnlineStatus && queryClient) {
          queryClient.resumePausedMutations();
        }
        previousOnlineStatus = online;
      });
    });
  }
}

/**
 * Reset listener registration flag (primarily for test isolation)
 */
export function resetOnlineManagerSetupForTests(): void {
  isOnlineListenerAttached = false;
  previousOnlineStatus = true;
}
