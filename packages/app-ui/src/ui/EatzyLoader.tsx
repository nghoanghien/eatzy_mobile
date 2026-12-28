import React, { useEffect, useMemo, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { useIsLoopPaused } from "./pageVisibility";

const ROUND_MS = 1300;
const GREEN = "#78C841";
const INK = { light: "#1A1A1A", dark: "#FFFFFF" } as const;

export interface LoaderLook {
  /** Of the app, in its two colours. */
  name: readonly { text: string; isGreen?: boolean }[];
  /** Of each drawing. */
  width: number;
  height: number;
  /** How far they go to either side. */
  reach: number;
  green: string;
  ink: string;
}

/** Chopsticks and a spoon, for the customers. */
let look: LoaderLook = {
  name: [{ text: "my." }, { text: "Eatzy", isGreen: true }],
  width: 24,
  height: 40,
  reach: 12,
  green:
    "M4.4 3.3a1.8 1.8 0 0 1 3.6-.5L11.2 37a.9.9 0 0 1-1.8.3ZM19.6 3.3a1.8 1.8 0 0 0-3.6-.5L12.8 37a.9.9 0 0 0 1.8.3Z",
  ink: "M12 1c4.2 0 7 4.2 7 9.5 0 5-2 8.4-5 9.4v16.6a2 2 0 0 1-4 0V19.9c-3-1-5-4.4-5-9.4C5 5.2 7.8 1 12 1Z",
};

/** The name and the drawings of another app, set once before anything is drawn. */
export function configureLoader(next: LoaderLook) {
  look = next;
}

/** Points of a round: enough of them to look like a circle. */
const STEPS = Array.from({ length: 17 }, (_, i) => i / 16);

/** Somewhere on the round, `from` being where it starts. */
function around(progress: Animated.Value, from: number) {
  const over = <T extends number | string>(at: (cos: number, sin: number) => T) =>
    progress.interpolate({
      inputRange: STEPS,
      outputRange: STEPS.map((step) => {
        const angle = 2 * Math.PI * (step + from);
        return at(Math.cos(angle), Math.sin(angle));
      }) as number[] | string[],
    });
  return {
    opacity: over((_, sin) => 0.78 + 0.22 * sin),
    transform: [
      { translateX: over((cos) => look.reach * cos) },
      { rotate: over((cos) => `${(12 * cos).toFixed(2)}deg`) },
      { scale: over((_, sin) => 1 + 0.12 * sin) },
    ],
  };
}

interface EatzyLoaderProps {
  /** Of what it lies on. */
  on?: keyof typeof INK;
}

/**
 * The name of the app, and under it two drawings that go around each other. One loop on the native driver, and one that
 * has no second part: React is busy with what it stands in for, and could not start that in time.
 */
export function EatzyLoader({ on = "light" }: EatzyLoaderProps) {
  const [progress] = useState(() => new Animated.Value(0));
  const isPaused = useIsLoopPaused();
  useEffect(() => {
    if (isPaused) return;
    const loop = Animated.loop(
      Animated.timing(progress, { toValue: 1, duration: ROUND_MS, easing: Easing.linear, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [isPaused, progress]);
  const green = useMemo(() => around(progress, 0), [progress]);
  const ink = useMemo(() => around(progress, 0.5), [progress]);
  return (
    <View className="items-center gap-3" accessible accessibilityRole="progressbar" accessibilityLabel="Loading">
      <Text className="font-anton text-4xl font-black tracking-tight" style={styles.name}>
        {look.name.map(({ text, isGreen }) => (
          <Text key={text} style={{ color: isGreen ? GREEN : INK[on] }}>
            {text}
          </Text>
        ))}
      </Text>
      <View style={styles.box}>
        <Animated.View style={[styles.piece, ink]}>
          <Drawing path={look.ink} color={INK[on]} />
        </Animated.View>
        <Animated.View style={[styles.piece, green]}>
          <Drawing path={look.green} color={GREEN} />
        </Animated.View>
      </View>
    </View>
  );
}

const Drawing = ({ path, color }: { path: string; color: string }) => (
  <Svg width={look.width} height={look.height} viewBox={`0 0 ${look.width} ${look.height}`}>
    <Path d={path} fill={color} fillRule="evenodd" />
  </Svg>
);

const styles = StyleSheet.create({
  name: { lineHeight: 54 },
  box: { width: 80, height: 52, alignItems: "center", justifyContent: "center" },
  piece: { position: "absolute" },
});
