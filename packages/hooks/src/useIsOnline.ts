import { useSyncExternalStore } from "react";
import { onlineManager } from "@tanstack/react-query";

function subscribe(onStoreChange: () => void): () => void {
  return onlineManager.subscribe(onStoreChange);
}

function getSnapshot(): boolean {
  return onlineManager.isOnline();
}

function getServerSnapshot(): boolean {
  return true;
}

/**
 * Hook to reactively read network connectivity state backed by TanStack Query's onlineManager.
 * Uses `useSyncExternalStore` for tear-free subscription and optimal re-rendering.
 *
 * @returns boolean `true` if connected, `false` if offline.
 */
export function useIsOnline(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
