import type * as ExpoHaptics from "expo-haptics";

export type HapticsType = typeof ExpoHaptics;

export interface HapticsConfig {
  /**
   * Synchronous getter returning whether haptic feedback is enabled.
   * Typically injected by the consuming app from user preferences (e.g. Zustand + MMKV).
   */
  isEnabled?: () => boolean;
}

// Module cache and mock instance holder
let nativeHaptics: HapticsType | null = null;
let mockHaptics: HapticsType | null = null;

let lastHapticTimestamp = 0;
let currentThrottleMs = 60; // 60ms throttle window to prevent feedback stuttering
let isHapticsEnabledFn: () => boolean = () => true;

const isDev =
  typeof __DEV__ !== "undefined"
    ? Boolean(__DEV__)
    : typeof process !== "undefined" && process.env?.NODE_ENV !== "production";

/**
 * Configure global haptic feedback behavior via Dependency Injection.
 * Decouples the UI design system from any specific state management store.
 */
export function configureHaptics(config: HapticsConfig): void {
  if (config.isEnabled) {
    isHapticsEnabledFn = config.isEnabled;
  }
}

/**
 * Configure throttle threshold in milliseconds (default: 60ms).
 */
export function setHapticsThrottleMs(ms: number): void {
  currentThrottleMs = Math.max(0, ms);
}

/**
 * Get the current throttle threshold in milliseconds.
 */
export function getHapticsThrottleMs(): number {
  return currentThrottleMs;
}

/**
 * Allow test suites or custom runners to inject a mock Haptics implementation.
 */
export function setMockHaptics(mock: HapticsType | null): void {
  mockHaptics = mock;
}

/**
 * Reset internal timestamp, mock, and injection state (useful in test teardowns).
 */
export function resetHapticsState(): void {
  lastHapticTimestamp = 0;
  mockHaptics = null;
  isHapticsEnabledFn = () => true;
}

const isWebEnvironment =
  typeof globalThis !== "undefined" && "document" in globalThis;

const isNodeTestEnv =
  typeof process !== "undefined" &&
  (Boolean(process.env?.NODE_TEST_CONTEXT) || process.env?.NODE_ENV === "test");

/**
 * Lazy resolve native expo-haptics module.
 * Guaranteed no-op on Web or Node.js test environments without mocks.
 */
function getHapticsModule(): HapticsType | null {
  if (mockHaptics) {
    return mockHaptics;
  }

  if (isWebEnvironment || isNodeTestEnv) {
    return null;
  }

  if (nativeHaptics) {
    return nativeHaptics;
  }

  try {
    nativeHaptics = require("expo-haptics") as HapticsType;
    return nativeHaptics;
  } catch {
    // Graceful no-op fallback when native module is not present in client build
    mockHaptics = {
      selectionAsync: async () => {},
      impactAsync: async () => {},
      notificationAsync: async () => {},
      ImpactFeedbackStyle: {} as any,
      NotificationFeedbackType: {} as any,
    } as any;
    return mockHaptics;
  }
}

/**
 * Check if haptic feedback is allowed by user settings.
 * Uses the injected getter function without coupling to any store.
 */
function isHapticsEnabled(): boolean {
  try {
    return isHapticsEnabledFn();
  } catch {
    return true; // Default to true on error
  }
}

/**
 * Rate-limiter to prevent overwhelming the device vibration motor with rapid bursts.
 */
function shouldThrottle(now: number = Date.now()): boolean {
  if (now - lastHapticTimestamp < currentThrottleMs) {
    return true;
  }
  lastHapticTimestamp = now;
  return false;
}

/**
 * Semantic Haptic Feedback API for Eatzy Mobile.
 * All methods are strictly fire-and-forget (return void, never throw).
 *
 * RULES:
 * - NO vibration during scrolling, typing, or auto-running animations.
 * - Only trigger on deliberate, discrete user gestures (swipes, buttons, toggles, success/error states).
 */
export const haptic = {
  /**
   * Subtle tick for tab switches, segmented controls, or radio/checkbox toggles.
   */
  selection(): void {
    if (!isHapticsEnabled() || shouldThrottle()) return;
    try {
      const mod = getHapticsModule();
      mod?.selectionAsync().catch((err: unknown) => {
        if (isDev) console.warn("[Haptics] selectionAsync failed:", err);
      });
    } catch (err: unknown) {
      if (isDev) console.warn("[Haptics] selection failed:", err);
    }
  },

  /**
   * Light impact for secondary buttons, swipe threshold crossing, or item dismissals.
   */
  light(): void {
    if (!isHapticsEnabled() || shouldThrottle()) return;
    try {
      const mod = getHapticsModule();
      if (mod) {
        const style =
          mod.ImpactFeedbackStyle?.Light ??
          ("light" as ExpoHaptics.ImpactFeedbackStyle);
        mod.impactAsync(style).catch((err: unknown) => {
          if (isDev) console.warn("[Haptics] impactAsync(Light) failed:", err);
        });
      }
    } catch (err: unknown) {
      if (isDev) console.warn("[Haptics] light failed:", err);
    }
  },

  /**
   * Medium impact for primary actions, critical toggles (e.g. Driver Online), or modal launches.
   */
  medium(): void {
    if (!isHapticsEnabled() || shouldThrottle()) return;
    try {
      const mod = getHapticsModule();
      if (mod) {
        const style =
          mod.ImpactFeedbackStyle?.Medium ??
          ("medium" as ExpoHaptics.ImpactFeedbackStyle);
        mod.impactAsync(style).catch((err: unknown) => {
          if (isDev) console.warn("[Haptics] impactAsync(Medium) failed:", err);
        });
      }
    } catch (err: unknown) {
      if (isDev) console.warn("[Haptics] medium failed:", err);
    }
  },

  /**
   * Heavy impact for destructive or high-impact actions (e.g. Cancel order, Delete account).
   */
  heavy(): void {
    if (!isHapticsEnabled() || shouldThrottle()) return;
    try {
      const mod = getHapticsModule();
      if (mod) {
        const style =
          mod.ImpactFeedbackStyle?.Heavy ??
          ("heavy" as ExpoHaptics.ImpactFeedbackStyle);
        mod.impactAsync(style).catch((err: unknown) => {
          if (isDev) console.warn("[Haptics] impactAsync(Heavy) failed:", err);
        });
      }
    } catch (err: unknown) {
      if (isDev) console.warn("[Haptics] heavy failed:", err);
    }
  },

  /**
   * Celebratory vibration pattern for completed orders, successful delivery, or payment done.
   */
  success(): void {
    if (!isHapticsEnabled() || shouldThrottle()) return;
    try {
      const mod = getHapticsModule();
      if (mod) {
        const type =
          mod.NotificationFeedbackType?.Success ??
          ("success" as ExpoHaptics.NotificationFeedbackType);
        mod.notificationAsync(type).catch((err: unknown) => {
          if (isDev)
            console.warn("[Haptics] notificationAsync(Success) failed:", err);
        });
      }
    } catch (err: unknown) {
      if (isDev) console.warn("[Haptics] success failed:", err);
    }
  },

  /**
   * Cautionary vibration for order rejections, countdown expirations, or irreversible warnings.
   */
  warning(): void {
    if (!isHapticsEnabled() || shouldThrottle()) return;
    try {
      const mod = getHapticsModule();
      if (mod) {
        const type =
          mod.NotificationFeedbackType?.Warning ??
          ("warning" as ExpoHaptics.NotificationFeedbackType);
        mod.notificationAsync(type).catch((err: unknown) => {
          if (isDev)
            console.warn("[Haptics] notificationAsync(Warning) failed:", err);
        });
      }
    } catch (err: unknown) {
      if (isDev) console.warn("[Haptics] warning failed:", err);
    }
  },

  /**
   * Distinct error vibration for payment failures, network dropouts, or invalid form submissions.
   */
  error(): void {
    if (!isHapticsEnabled() || shouldThrottle()) return;
    try {
      const mod = getHapticsModule();
      if (mod) {
        const type =
          mod.NotificationFeedbackType?.Error ??
          ("error" as ExpoHaptics.NotificationFeedbackType);
        mod.notificationAsync(type).catch((err: unknown) => {
          if (isDev)
            console.warn("[Haptics] notificationAsync(Error) failed:", err);
        });
      }
    } catch (err: unknown) {
      if (isDev) console.warn("[Haptics] error failed:", err);
    }
  },
};
