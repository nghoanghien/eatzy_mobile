import React, { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet } from "react-native";

/** The ring that the web shows around a focused input: 4px of half transparent blue. */
const RING_WIDTH = 4;
const RING_COLOR = "rgba(59,130,246,0.5)";
/** Tailwind `transition-all` */
const EASING = Easing.bezier(0.4, 0, 0.2, 1);

/** 0 → 1 while `isOn`, on the native driver. */
export function useFade(isOn: boolean, duration = 150) {
  const [value] = useState(() => new Animated.Value(isOn ? 1 : 0));
  useEffect(() => {
    Animated.timing(value, { toValue: isOn ? 1 : 0, duration, easing: EASING, useNativeDriver: true }).start();
  }, [duration, isOn, value]);
  return value;
}

interface FocusRingProps {
  isFocused: boolean;
  /** Corner radius of the box it goes around. */
  radius: number;
  color?: string;
}

/** Fades in around the box next to it. Both need a parent that does not clip. */
export function FocusRing({ isFocused, radius, color = RING_COLOR }: FocusRingProps) {
  const opacity = useFade(isFocused);
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.ring, { borderRadius: radius + RING_WIDTH, borderColor: color, opacity }]}
    />
  );
}

const styles = StyleSheet.create({
  ring: {
    position: "absolute",
    top: -RING_WIDTH,
    left: -RING_WIDTH,
    right: -RING_WIDTH,
    bottom: -RING_WIDTH,
    borderWidth: RING_WIDTH,
  },
});
