import React, { useEffect, useRef } from "react";
import { useOverlayClosing, useOverlayMoving } from "@repo/ui";
import { useIsPageVisible } from "./pageVisibility";
import { Animated, Easing, type EasingFunction, type StyleProp, type ViewStyle } from "react-native";

interface LoopFrame {
  opacity?: number;
  scale?: number;
  translateX?: number;
  translateY?: number;
  /** Degrees. */
  rotate?: number;
}

interface LoopViewProps {
  from: LoopFrame;
  to: LoopFrame;
  /** Time from `from` to `to`, in ms. */
  duration: number;
  /** Wait before the first run only, to put several loops out of step. */
  delay?: number;
  easing?: EasingFunction;
  /** Play back to `from` instead of jumping to it. */
  reverse?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

/**
 * Animation that repeats for as long as it is on screen. It runs on the native driver: a Reanimated loop
 * commits the whole view tree again on every frame, which kept the UI thread half busy on an idle Home.
 */
export function LoopView({
  from,
  to,
  duration,
  delay = 0,
  easing = Easing.linear,
  reverse = false,
  style,
  children,
}: LoopViewProps) {
  const progress = useRef(new Animated.Value(0)).current;
  // Inside a sheet or a page that is kept mounted but not shown there is nobody to see it
  const isClosed = useOverlayClosing();
  const isMoving = useOverlayMoving();
  const isPageVisible = useIsPageVisible();
  const isPaused = isClosed || isMoving || !isPageVisible;

  useEffect(() => {
    if (isPaused) return;
    const run = (toValue: number) => Animated.timing(progress, { toValue, duration, easing, useNativeDriver: true });
    const loop = Animated.loop(reverse ? Animated.sequence([run(1), run(0)]) : run(1));
    const timer = setTimeout(() => loop.start(), delay);
    return () => {
      clearTimeout(timer);
      loop.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `easing` is often an inline function
  }, [progress, duration, delay, reverse, isPaused]);

  const between = (key: keyof LoopFrame, rest: number) =>
    progress.interpolate({ inputRange: [0, 1], outputRange: [from[key] ?? rest, to[key] ?? rest] });
  const has = (key: keyof LoopFrame) => from[key] !== undefined || to[key] !== undefined;

  const turn = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [`${from.rotate ?? 0}deg`, `${to.rotate ?? 0}deg`],
  });

  const transform = [
    ...(has("translateX") ? [{ translateX: between("translateX", 0) }] : []),
    ...(has("translateY") ? [{ translateY: between("translateY", 0) }] : []),
    ...(has("scale") ? [{ scale: between("scale", 1) }] : []),
    ...(has("rotate") ? [{ rotate: turn }] : []),
  ];

  return (
    <Animated.View style={[style, has("opacity") && { opacity: between("opacity", 1) }, transform.length > 0 && { transform }]}>
      {children}
    </Animated.View>
  );
}
