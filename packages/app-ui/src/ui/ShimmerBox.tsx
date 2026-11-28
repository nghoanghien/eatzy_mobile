import React, { useEffect, useState, type ReactNode } from "react";
import { Animated, Easing, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { MotiView } from "@repo/ui";
import { useIsLoopPaused } from "./pageVisibility";

/** The web moves a gradient twice as wide as the box by four box widths in 2 seconds, which repeats every second. */
const CYCLE_MS = 1000;

// One clock for every placeholder on screen, on the native driver. It stops with the last of them that can be seen.
const clock = new Animated.Value(0);
let running: Animated.CompositeAnimation | null = null;
let users = 0;
let hasRun = false;

function useClock() {
  const isPaused = useIsLoopPaused();
  useEffect(() => {
    if (isPaused) return;
    users += 1;
    if (!running) {
      // Not the first time: before the native driver has it, every placeholder in the app would be written again
      if (hasRun) clock.setValue(0);
      hasRun = true;
      running = Animated.loop(
        Animated.timing(clock, { toValue: 1, duration: CYCLE_MS, easing: Easing.linear, useNativeDriver: true }),
      );
      running.start();
    }
    return () => {
      users -= 1;
      if (users > 0) return;
      running?.stop();
      running = null;
    };
  }, [isPaused]);
}

/** [resting colour, colour of the light band] of the web placeholders. */
const TONES = {
  gray200: ["#E5E7EB", "#FAFBFB"],
  gray100: ["#F3F4F6", "#FDFDFD"],
  gray50: ["#F9FAFB", "#FEFEFE"],
  dark: ["#374151", "#4D5562"],
  white40: ["rgba(255,255,255,0.4)", "rgba(255,255,255,0.2)"],
  white30: ["rgba(255,255,255,0.3)", "rgba(255,255,255,0.1)"],
  white20: ["rgba(255,255,255,0.2)", "rgba(255,255,255,0.1)"],
  white10: ["rgba(255,255,255,0.1)", "rgba(255,255,255,0.05)"],
  black20: ["rgba(0,0,0,0.2)", "rgba(0,0,0,0.1)"],
  bark: ["rgba(139,115,85,0.2)", "rgba(139,115,85,0.4)"],
  ink: ["rgba(44,36,22,0.1)", "rgba(44,36,22,0.2)"],
  soil: ["rgba(90,74,58,0.1)", "rgba(90,74,58,0.2)"],
  paper: ["rgba(255,255,255,0.6)", "rgba(255,255,255,0.9)"],
} as const;

interface ShimmerBoxProps {
  tone?: keyof typeof TONES;
  className?: string;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

/** Placeholder with a band of light sweeping over it (web: `linear-gradient(90deg, a 25%, b 50%, a 75%)`). */
export function ShimmerBox({ tone = "gray200", className = "", style, children }: ShimmerBoxProps) {
  useClock();
  const [width, setWidth] = useState(0);
  const [base, light] = TONES[tone];
  return (
    <View
      className={`overflow-hidden ${className}`}
      style={style}
      onLayout={(e) => setWidth(Math.ceil(e.nativeEvent.layout.width))}
    >
      {width > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.sweep,
            {
              width: width * 4,
              transform: [{ translateX: clock.interpolate({ inputRange: [0, 1], outputRange: [0, -2 * width] }) }],
            },
          ]}
        >
          <LinearGradient
            colors={[base, base, light, base, base, light, base, base]}
            locations={[0, 0.125, 0.25, 0.375, 0.625, 0.75, 0.875, 1]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: base }]} />
      )}
      {children}
    </View>
  );
}

/** Light band running once per 1.5 seconds from left to right (web: `x: -100% → 100%`). */
export function SweepLight({ color = "rgba(255,255,255,0.4)", width }: { color?: string; width: number }) {
  const [x] = useState(() => new Animated.Value(0));
  const isPaused = useIsLoopPaused();
  useEffect(() => {
    if (isPaused) return;
    const loop = Animated.loop(
      Animated.timing(x, { toValue: 1, duration: 1500, easing: Easing.linear, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [isPaused, x]);
  const clear = color.replace(/[\d.]+\)$/, "0)");
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        { transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [-width, width] }) }] },
      ]}
    >
      <LinearGradient
        colors={[clear, color, clear]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={StyleSheet.absoluteFill}
      />
    </Animated.View>
  );
}

/** One line of text that is still loading. */
export function TextShimmer({ width, height, className = "" }: { width: number; height: number; className?: string }) {
  return (
    <View className={`rounded-md bg-gray-200 overflow-hidden ${className}`} style={{ width, height }}>
      <SweepLight width={width} />
    </View>
  );
}

interface EnterProps {
  index?: number;
  /** There at once, where cards were a moment ago: they must not leave a hole behind. */
  isStill?: boolean;
  className?: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

const SHOWN = { opacity: 1, translateY: 0, scale: 1 };

/** Entrance of the placeholder cards, one after the other. */
export function ShimmerEnter({ index = 0, isStill, className, style, children }: EnterProps) {
  return (
    <MotiView
      from={isStill ? SHOWN : { opacity: 0, translateY: 20, scale: 0.95 }}
      animate={SHOWN}
      transition={{ type: "spring", damping: 15, stiffness: 100, delay: index * 100 }}
      className={className}
      style={style}
    >
      {children}
    </MotiView>
  );
}

const styles = StyleSheet.create({ sweep: { position: "absolute", top: 0, bottom: 0, left: 0 } });
