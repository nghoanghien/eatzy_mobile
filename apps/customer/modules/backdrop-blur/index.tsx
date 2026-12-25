import React, { type ReactNode } from "react";
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { requireNativeView } from "expo";
import { BlurView } from "expo-blur";

/** The native blur needs Android 10. */
export const HAS_BACKDROP_BLUR = Platform.OS === "ios" || (Platform.OS === "android" && Number(Platform.Version) >= 29);

const isAndroid = Platform.OS === "android" && HAS_BACKDROP_BLUR;
const NativeSource = isAndroid
  ? requireNativeView<{ style?: StyleProp<ViewStyle>; children?: ReactNode }>("EatzyBackdropSource")
  : View;
const NativeBlur = isAndroid
  ? requireNativeView<{ style?: StyleProp<ViewStyle>; radius: number; pointerEvents?: "none" }>("EatzyBackdropBlur")
  : null;

/** Wraps the page that lies behind the glass. The glass itself must be outside of it. */
export function BackdropSource({ children }: { children: ReactNode }) {
  return <NativeSource style={styles.source}>{children}</NativeSource>;
}

interface BackdropBlurProps {
  /** What CSS `backdrop-filter: blur()` takes: 24 for `backdrop-blur-xl`. */
  radius?: number;
  /** Shown instead where the phone cannot blur. */
  fallbackColor: string;
}

/** Fills its parent with the blurred page. The parent needs `overflow: hidden` to round it off. */
export function BackdropBlur({ radius = 24, fallbackColor }: BackdropBlurProps) {
  if (NativeBlur) return <NativeBlur pointerEvents="none" radius={radius} style={StyleSheet.absoluteFill} />;
  if (Platform.OS === "ios") return <BlurView intensity={radius * 2} tint="default" style={StyleSheet.absoluteFill} />;
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: fallbackColor }]} />;
}

const styles = StyleSheet.create({ source: { flex: 1 } });
