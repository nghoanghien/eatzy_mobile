import type { NetInfoState } from "@react-native-community/netinfo";

/**
 * Partial interface representing the minimal network state needed to determine online status.
 */
export interface MinimalNetworkState {
  isConnected?: boolean | null;
  isInternetReachable?: boolean | null;
}

/**
 * Determines whether the device is considered online for network requests.
 *
 * Evaluation rules:
 * 1. isConnected must be strictly true (not false, not undefined, not null).
 * 2. isInternetReachable must NOT be false (meaning true or null).
 *    Note: isInternetReachable is null during application startup while NetInfo performs
 *    its background reachability ping. Treating null as offline causes premature flashes
 *    of offline state, so null is treated as optimistically reachable.
 */
export function isNetInfoOnline(state?: MinimalNetworkState | NetInfoState | null): boolean {
  if (!state) return false;
  const isConnected = state.isConnected === true;
  const isReachable = state.isInternetReachable !== false;
  return isConnected && isReachable;
}
