import React, { useEffect, useState, type ReactNode } from "react";
import { Animated, Easing, View } from "react-native";

interface ShakeProps {
  axis?: "x" | "y";
  /** Offsets it goes through, starting from 0. */
  steps: number[];
  duration: number;
  /** Times to play it; -1 keeps going. */
  times?: number;
  /** Pause between two rounds. */
  pause?: number;
  className?: string;
  children: ReactNode;
}

/** framer-motion keyframes on one axis: `animate={{ x: [-4, 4, -4, 4, 0] }}`. */
export function Shake({ axis = "x", steps, duration, times = 1, pause = 0, className, children }: ShakeProps) {
  const [offset] = useState(() => new Animated.Value(0));
  const path = steps.join();
  useEffect(() => {
    const points = path.split(",").map(Number);
    const step = (toValue: number, i: number) =>
      Animated.timing(offset, {
        toValue,
        duration: i === 0 ? 0 : duration / (points.length - 1),
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      });
    const round = Animated.sequence([...points.map(step), Animated.delay(pause)]);
    const loop = Animated.loop(round, { iterations: times });
    loop.start();
    return () => loop.stop();
  }, [duration, offset, path, pause, times]);
  return (
    <Animated.View style={{ transform: [axis === "x" ? { translateX: offset } : { translateY: offset }] }}>
      <View className={className}>{children}</View>
    </Animated.View>
  );
}
