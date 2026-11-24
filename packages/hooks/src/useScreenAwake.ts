import { useEffect, useRef } from "react";
import {
  activateKeepAwakeAsync,
  deactivateKeepAwake,
  isAvailableAsync,
} from "expo-keep-awake";
import { useAppSettingsStore } from "@repo/store";

// Global __DEV__ declaration for React Native environment
declare const __DEV__: boolean;

/**
 * Standard tags used across Eatzy apps
 */
export const SCREEN_AWAKE_TAGS = {
  DRIVER_ONLINE: "eatzy-driver-online",
  RESTAURANT_KDS_OPEN: "eatzy-restaurant-kds-open",
  CUSTOM: "eatzy-custom-awake",
} as const;

export type ScreenAwakeTag =
  (typeof SCREEN_AWAKE_TAGS)[keyof typeof SCREEN_AWAKE_TAGS] | string;

export interface ScreenAwakeRefState {
  isActivated: boolean;
  isMounted: boolean;
}

/**
 * Synchronize keep-awake state for a given tag.
 * Handles idempotent activation, deactivation, and safe error catching.
 */
export async function syncScreenAwakeState(
  enabled: boolean,
  tag: string,
  state: ScreenAwakeRefState,
): Promise<void> {
  if (enabled) {
    if (!state.isActivated) {
      try {
        await activateKeepAwakeAsync(tag);
        if (state.isMounted) {
          state.isActivated = true;
        } else {
          // Unmounted while async activation was in-flight
          await deactivateKeepAwake(tag);
        }
      } catch (error) {
        if (typeof __DEV__ !== "undefined" && __DEV__) {
          console.warn(
            `[useScreenAwake] Failed to activate screen keep-awake for tag "${tag}":`,
            error,
          );
        }
      }
    }
  } else {
    if (state.isActivated) {
      try {
        await deactivateKeepAwake(tag);
      } catch (error) {
        if (typeof __DEV__ !== "undefined" && __DEV__) {
          console.warn(
            `[useScreenAwake] Failed to deactivate screen keep-awake for tag "${tag}":`,
            error,
          );
        }
      }
      state.isActivated = false;
    }
  }
}

/**
 * Clean up keep-awake state on component unmount
 */
export async function cleanupScreenAwakeState(
  tag: string,
  state: ScreenAwakeRefState,
): Promise<void> {
  state.isMounted = false;
  if (state.isActivated) {
    try {
      await deactivateKeepAwake(tag);
    } catch (error) {
      if (typeof __DEV__ !== "undefined" && __DEV__) {
        console.warn(
          `[useScreenAwake] Cleanup error while deactivating tag "${tag}":`,
          error,
        );
      }
    }
    state.isActivated = false;
  }
}

/**
 * Programmatic helper to activate keep-awake
 * @returns boolean indicating success
 */
export async function activateScreenAwake(
  tag: string = SCREEN_AWAKE_TAGS.CUSTOM,
): Promise<boolean> {
  try {
    await activateKeepAwakeAsync(tag);
    return true;
  } catch (error) {
    if (typeof __DEV__ !== "undefined" && __DEV__) {
      console.warn(
        `[useScreenAwake] Failed to activate screen keep-awake for tag "${tag}":`,
        error,
      );
    }
    return false;
  }
}

/**
 * Programmatic helper to deactivate keep-awake
 * @returns boolean indicating success
 */
export async function deactivateScreenAwake(
  tag: string = SCREEN_AWAKE_TAGS.CUSTOM,
): Promise<boolean> {
  try {
    await deactivateKeepAwake(tag);
    return true;
  } catch (error) {
    if (typeof __DEV__ !== "undefined" && __DEV__) {
      console.warn(
        `[useScreenAwake] Failed to deactivate screen keep-awake for tag "${tag}":`,
        error,
      );
    }
    return false;
  }
}

/**
 * Check if keep-awake is supported on the current device
 */
export async function isScreenAwakeSupported(): Promise<boolean> {
  try {
    return await isAvailableAsync();
  } catch {
    return false;
  }
}

/**
 * Hook to keep the device screen awake based on a condition and a distinct tag.
 *
 * - Activates when `enabled` is true.
 * - Deactivates when `enabled` becomes false or when the component unmounts.
 * - Uses distinct `tag` so multiple features (driver online, restaurant open, map tracking)
 *   can manage keep-awake independently without overriding each other.
 * - Entirely idempotent and non-crashing (catches native errors safely).
 *
 * @param enabled Whether the screen should be kept awake
 * @param tag Distinct identifier for this keep-awake lock
 */
export function createScreenAwakeController() {
  let current: { tag: string; state: ScreenAwakeRefState } | undefined;
  let queue = Promise.resolve();
  return {
    update(enabled: boolean, tag: string): Promise<void> {
      const previous = current;
      if (previous) previous.state.isMounted = false;
      const next = { tag, state: { isActivated: false, isMounted: true } };
      current = next;
      // Serialize cleanup and activation. A late activation from an old render
      // must finish releasing its tag before a newer render acquires it.
      queue = queue.then(async () => {
        if (previous)
          await cleanupScreenAwakeState(previous.tag, previous.state);
        if (next.state.isMounted)
          await syncScreenAwakeState(enabled, tag, next.state);
      });
      return queue;
    },
    release(): Promise<void> {
      const previous = current;
      current = undefined;
      if (previous) previous.state.isMounted = false;
      queue = queue.then(async () => {
        if (previous)
          await cleanupScreenAwakeState(previous.tag, previous.state);
      });
      return queue;
    },
  };
}

export function useScreenAwake(
  enabled: boolean = true,
  tag: ScreenAwakeTag = SCREEN_AWAKE_TAGS.CUSTOM,
): void {
  const controller = useRef<ReturnType<
    typeof createScreenAwakeController
  > | null>(null);
  if (!controller.current) controller.current = createScreenAwakeController();

  useEffect(() => {
    const activeController = controller.current!;
    void activeController.update(enabled, tag);

    return () => {
      void activeController.release();
    };
  }, [enabled, tag]);
}

/**
 * Hook to access and update the user's keep-awake preference (persisted in MMKV)
 */
export function useKeepAwakeSetting() {
  const keepAwakeWhenOnline = useAppSettingsStore(
    (state) => state.keepAwakeWhenOnline,
  );
  const setKeepAwakeWhenOnline = useAppSettingsStore(
    (state) => state.setKeepAwakeWhenOnline,
  );
  const toggleKeepAwakeWhenOnline = useAppSettingsStore(
    (state) => state.toggleKeepAwakeWhenOnline,
  );

  return {
    keepAwakeWhenOnline,
    setKeepAwakeWhenOnline,
    toggleKeepAwakeWhenOnline,
  };
}
