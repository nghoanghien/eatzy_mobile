import {
  useKeyboardAnimation,
  useReanimatedKeyboardAnimation,
} from "react-native-keyboard-controller";

/**
 * useKeyboardInset
 *
 * Hook providing real-time keyboard animation metrics (height and progress).
 * Returns both Reanimated shared values and standard Animated values for flexible usage.
 */
export function useKeyboardInset() {
  const reanimated = useReanimatedKeyboardAnimation();
  const animated = useKeyboardAnimation();

  return {
    /**
     * Reanimated SharedValue representing current keyboard height
     * (0 when closed, negative translation when opened, e.g. -336 on iOS).
     */
    height: reanimated.height,
    /**
     * Reanimated SharedValue representing transition progress (0: closed, 1: fully opened).
     */
    progress: reanimated.progress,
    /**
     * Standard Animated.Value for standard React Native Animated API consumers.
     */
    animatedHeight: animated.height,
    animatedProgress: animated.progress,
  };
}

export default useKeyboardInset;
