import React from "react";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

type Direction = "t" | "b" | "l" | "r" | "tr" | "tl" | "br" | "bl";

const VECTORS: Record<Direction, { start: { x: number; y: number }; end: { x: number; y: number } }> = {
  // Tailwind semantics: `bg-gradient-to-t` runs FROM the bottom edge TOWARD the top.
  t: { start: { x: 0, y: 1 }, end: { x: 0, y: 0 } },
  b: { start: { x: 0, y: 0 }, end: { x: 0, y: 1 } },
  l: { start: { x: 1, y: 0 }, end: { x: 0, y: 0 } },
  r: { start: { x: 0, y: 0 }, end: { x: 1, y: 0 } },
  tr: { start: { x: 0, y: 1 }, end: { x: 1, y: 0 } },
  tl: { start: { x: 1, y: 1 }, end: { x: 0, y: 0 } },
  br: { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } },
  bl: { start: { x: 1, y: 0 }, end: { x: 0, y: 1 } },
};

interface ScrimProps {
  /** Tailwind `bg-gradient-to-{dir}`. */
  to: Direction;
  /** Colour at the origin edge (`from-*`). */
  from: string;
  /** Optional middle stop (`via-*`). */
  via?: string;
  /** Colour at the far edge (`to-*`); defaults to a transparent version of `from`. */
  end?: string;
  /** Stop position of `via` (0-1). Tailwind centres it. */
  viaStop?: number;
  style?: StyleProp<ViewStyle>;
}

const transparentOf = (c: string) => (c.startsWith("rgba") ? c.replace(/[\d.]+\)$/, "0)") : "rgba(0,0,0,0)");

/**
 * Real `bg-gradient-to-*` for React Native (backed by expo-linear-gradient).
 * Absolutely positioned and non-interactive by default; size it with `style` (height / inset).
 */
export function Scrim({ to, from, via, end, viaStop = 0.5, style }: ScrimProps) {
  const v = VECTORS[to];
  const last = end ?? transparentOf(via ?? from);
  const colors = via ? ([from, via, last] as const) : ([from, last] as const);
  const locations = via ? ([0, viaStop, 1] as const) : ([0, 1] as const);
  return (
    <LinearGradient
      pointerEvents="none"
      colors={colors as unknown as readonly [string, string, ...string[]]}
      locations={locations as unknown as readonly [number, number, ...number[]]}
      start={v.start}
      end={v.end}
      style={[StyleSheet.absoluteFill, style]}
    />
  );
}

export const black = (a: number) => `rgba(0,0,0,${a})`;
