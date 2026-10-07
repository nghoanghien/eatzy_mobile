import React from "react";
import { Animated } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { isExpoGo } from "./KeyboardProvider";

function useKeyboardInsetExpoGo() {
  const height = useSharedValue(0);
  const progress = useSharedValue(0);
  const animatedHeight = React.useRef(new Animated.Value(0)).current;
  const animatedProgress = React.useRef(new Animated.Value(0)).current;

  return {
    height,
    progress,
    animatedHeight,
    animatedProgress,
  };
}

function useKeyboardInsetNative() {
  const {
    useKeyboardAnimation,
    useReanimatedKeyboardAnimation,
  } = require("react-native-keyboard-controller");

  const reanimated = useReanimatedKeyboardAnimation();
  const animated = useKeyboardAnimation();

  return {
    height: reanimated.height,
    progress: reanimated.progress,
    animatedHeight: animated.height,
    animatedProgress: animated.progress,
  };
}

/**
 * useKeyboardInset
 *
 * Hook providing real-time keyboard animation metrics (height and progress).
 * Returns both Reanimated shared values and standard Animated values for flexible usage.
 * In Expo Go, provides safe zeroed values without crashing on missing native modules.
 */
export function useKeyboardInset() {
  if (isExpoGo) {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    return useKeyboardInsetExpoGo();
  }

  // eslint-disable-next-line react-hooks/rules-of-hooks
  return useKeyboardInsetNative();
}

export default useKeyboardInset;
