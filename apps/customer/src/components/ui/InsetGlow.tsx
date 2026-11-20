import React from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

interface InsetGlowProps {
  /** Glow colour with alpha, e.g. "rgba(101,163,13,0.3)". */
  color: string;
  /** How far the glow reaches into the surface. */
  size?: number;
}

/**
 * Native stand-in for CSS `box-shadow: inset 0 0 20px <color>` (React Native has no inset shadows):
 * four edge gradients fading from `color` to transparent. Place it inside an `overflow: hidden` surface.
 */
export function InsetGlow({ color, size = 20 }: InsetGlowProps) {
  const clear = color.replace(/[\d.]+\)$/, "0)");
  const colors = [color, clear] as const;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient colors={colors} style={{ position: "absolute", top: 0, left: 0, right: 0, height: size }} />
      <LinearGradient colors={colors} style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: size }} start={{ x: 0, y: 1 }} end={{ x: 0, y: 0 }} />
      <LinearGradient colors={colors} style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: size }} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
      <LinearGradient colors={colors} style={{ position: "absolute", top: 0, bottom: 0, right: 0, width: size }} start={{ x: 1, y: 0 }} end={{ x: 0, y: 0 }} />
    </View>
  );
}
