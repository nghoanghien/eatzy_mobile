/**
 * Centralized Motion & Animation abstraction for Eatzy Mobile.
 * Unifies Moti (declarative framer-motion like syntax) and react-native-reanimated.
 */
import {
  MotiView as BaseMotiView,
  MotiText as BaseMotiText,
  MotiScrollView as BaseMotiScrollView,
  MotiImage as BaseMotiImage,
  AnimatePresence,
  useDynamicAnimation,
  useAnimationState,
  motify,
} from "moti";
import type { MotiProps, TransitionConfig } from "moti";

import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withRepeat,
  withSequence,
  withDelay,
  FadeIn,
  FadeOut,
  SlideInDown,
  SlideInUp,
  SlideOutDown,
  SlideOutUp,
  LinearTransition,
  interpolate,
  Extrapolation,
  runOnJS,
} from "react-native-reanimated";

import { withStableMotion } from "./stableMotion";

const MotiView = withStableMotion(BaseMotiView, "MotiView");
const MotiText = withStableMotion(BaseMotiText, "MotiText");
const MotiScrollView = withStableMotion(BaseMotiScrollView, "MotiScrollView");
const MotiImage = withStableMotion(BaseMotiImage, "MotiImage");

// 1. Declarative Moti exports
export {
  MotiView,
  MotiText,
  MotiScrollView,
  MotiImage,
  AnimatePresence,
  useDynamicAnimation,
  useAnimationState,
  motify,
};
export type { MotiProps, TransitionConfig };

// 2. React Native Reanimated core exports
export {
  Animated,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withRepeat,
  withSequence,
  withDelay,
  FadeIn,
  FadeOut,
  SlideInDown,
  SlideInUp,
  SlideOutDown,
  SlideOutUp,
  LinearTransition,
  interpolate,
  Extrapolation,
  runOnJS,
};

// 3. Motion facade matching framer-motion style on web (declarative via Moti)
export const Motion = {
  View: MotiView,
  Text: MotiText,
  ScrollView: MotiScrollView,
  Image: MotiImage,
  // Low-level animated primitives
  AnimatedView: Animated.View,
  AnimatedText: Animated.Text,
  AnimatedScrollView: Animated.ScrollView,
};
