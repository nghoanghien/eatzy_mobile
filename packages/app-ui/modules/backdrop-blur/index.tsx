import React, { type ComponentType, type ReactNode } from "react";
import { Animated, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { requireNativeModule, requireNativeView } from "expo";
import { BlurView } from "expo-blur";
import type { OverlayCoverableProps, OverlayTransitionProps } from "@repo/ui";

/** The native blur needs Android 10. */
export const HAS_BACKDROP_BLUR = Platform.OS === "ios" || (Platform.OS === "android" && Number(Platform.Version) >= 29);

const isAndroid = Platform.OS === "android" && HAS_BACKDROP_BLUR;
const NativeSource = isAndroid
  ? requireNativeView<{ style?: StyleProp<ViewStyle>; refreshMs?: number; children?: ReactNode }>("EatzyBackdropSource")
  : null;
const NativeBlur = isAndroid
  ? Animated.createAnimatedComponent(
      requireNativeView<{ style?: StyleProp<ViewStyle>; radius: number; page?: number; pointerEvents?: "none" }>(
        "EatzyBackdropBlur",
      ),
    )
  : null;

interface BackdropSourceProps {
  /**
   * The glass takes a new picture at most this often. For a page that changes with every frame, as a map does: each
   * picture draws the page once more.
   */
  refreshMs?: number;
  children: ReactNode;
}

/** Wraps the page that lies behind the glass. The glass itself must be outside of it. */
export function BackdropSource({ refreshMs, children }: BackdropSourceProps) {
  if (!NativeSource) return <View style={styles.source}>{children}</View>;
  return (
    <NativeSource refreshMs={refreshMs} style={styles.source}>
      {children}
    </NativeSource>
  );
}

interface BackdropBlurProps {
  /** What CSS `backdrop-filter: blur()` takes: 24 for `backdrop-blur-xl`. */
  radius?: number;
  /** Shown instead where the phone cannot blur. */
  fallbackColor: string;
  /** Number of the page that lies behind, where that changes at once: its last picture is then there at once too. */
  page?: Animated.Value;
}

/** Fills its parent with the blurred page. The parent needs `overflow: hidden` to round it off. */
export function BackdropBlur({ radius = 24, fallbackColor, page }: BackdropBlurProps) {
  if (NativeBlur)
    return <NativeBlur pointerEvents="none" radius={radius} page={page} style={StyleSheet.absoluteFill} />;
  if (Platform.OS === "ios") return <BlurView intensity={radius * 2} tint="default" style={StyleSheet.absoluteFill} />;
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: fallbackColor }]} />;
}

/** Left, top, width, height and corner radius, in dp on the screen. */
export type MorphBox = [x: number, y: number, width: number, height: number, radius: number];

interface MorphProps {
  /** Moves with the overlay of this name, see `tellOverlay` of `@repo/ui`. */
  name: string;
  isOpen: boolean;
  /** What it grows out of is hidden, so the closed box is drawn here. From the tap on it is drawn in any case. */
  isShown: boolean;
  closedBox: MorphBox;
  openBox: MorphBox;
  /** The box has arrived. */
  onRest: (isOpen: boolean) => void;
  /** Three views: the background, the content of the open box and the content of the closed one. */
  children: ReactNode;
}

const NativeMorph =
  Platform.OS === "android"
    ? requireNativeView<
        Omit<MorphProps, "onRest"> & {
          style?: StyleProp<ViewStyle>;
          pointerEvents?: "box-none";
          onRest?: (e: { nativeEvent: { isOpen: boolean } }) => void;
        }
      >("EatzyMorph")
    : null;

/** Whether one box can turn into the other. Where it cannot, the open one has to appear in some other way. */
export const HAS_MORPH = NativeMorph !== null;

/** A box that grows into another one while its content changes over (web: a shared `layoutId`). */
export function Morph({ onRest, ...props }: MorphProps) {
  if (!NativeMorph) return null;
  return (
    <NativeMorph
      {...props}
      pointerEvents="box-none"
      style={StyleSheet.absoluteFill}
      onRest={(e) => onRest(e.nativeEvent.isOpen)}
    />
  );
}

const NativeTransition =
  Platform.OS === "android"
    ? requireNativeView<
        Omit<OverlayTransitionProps, "onRest"> & {
          style?: StyleProp<ViewStyle>;
          onRest?: (e: { nativeEvent: { isOpen: boolean } }) => void;
        }
      >("EatzyTransition")
    : null;

/** Moves the overlays of `@repo/ui`, see `configureOverlayTransition`. */
export const OverlayTransition = NativeTransition
  ? ({ onRest, ...props }: OverlayTransitionProps) => (
      <NativeTransition {...props} style={styles.transition} onRest={(e) => onRest?.(e.nativeEvent.isOpen)} />
    )
  : null;

/** Holds the pages below the overlays of `@repo/ui`, see `configureOverlayTransition`. */
export const OverlayCoverable: ComponentType<OverlayCoverableProps> | null =
  Platform.OS === "android" ? requireNativeView<OverlayCoverableProps>("EatzyCoverable") : null;

/** Opens or closes the views above by their name, without waiting for React to render. */
export const tellTransition: ((name: string, isOpen: boolean) => void) | null =
  Platform.OS === "android" ? requireNativeModule("EatzyTransition").tell : null;

const styles = StyleSheet.create({
  source: { flex: 1 },
  /** A sheet that is lower than the screen stands on the bottom of it. */
  transition: { ...StyleSheet.absoluteFillObject, justifyContent: "flex-end" },
});
