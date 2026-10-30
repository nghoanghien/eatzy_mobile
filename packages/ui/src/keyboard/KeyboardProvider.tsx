import React from "react";
import { View, type ViewProps } from "react-native";
import Constants, { ExecutionEnvironment } from "expo-constants";

/**
 * Checks whether the app is currently running inside Expo Go client.
 */
export const isExpoGo =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

let hasWarnedKeyboard = false;

function warnExpoGoKeyboardFallbackOnce() {
  if (!hasWarnedKeyboard) {
    hasWarnedKeyboard = true;
    console.warn(
      "\n⚠️ [Eatzy Keyboard Warning]: react-native-keyboard-controller is not available inside Expo Go.\n" +
        "   👉 Bypassing native KeyboardProvider with safe pass-through view to allow Expo Go development.\n" +
        "   👉 For 60fps edge-to-edge native keyboard animations, run a Development Build (npx expo run:android).\n"
    );
  }
}

export type KeyboardProviderProps = {
  children: React.ReactNode;
  statusBarTranslucent?: boolean;
  navigationBarTranslucent?: boolean;
  preserveEdgeToEdge?: boolean;
  enabled?: boolean;
  preload?: boolean;
};

/**
 * Safe KeyboardProvider wrapper for Eatzy Mobile.
 * In a Development Build or Production binary, mounts the high-performance native KeyboardProvider.
 * In standard Expo Go, falls back to a pass-through View to prevent native module crash.
 */
export function KeyboardProvider({
  children,
  ...props
}: KeyboardProviderProps) {
  if (isExpoGo) {
    if (__DEV__) {
      warnExpoGoKeyboardFallbackOnce();
    }
    return <View style={{ flex: 1 }}>{children}</View>;
  }

  // Lazy load native provider to avoid triggering EventEmitter crash in Expo Go
  const NativeKeyboardProvider =
    require("react-native-keyboard-controller").KeyboardProvider;

  return <NativeKeyboardProvider {...props}>{children}</NativeKeyboardProvider>;
}

export default KeyboardProvider;
