import React from "react";
import { StyleSheet, View } from "react-native";
import { Pressable, Transition, useOverlayClosing, useOverlayName } from "@repo/ui";
import { BackdropBlur } from "../../modules/backdrop-blur";

interface BlurredBackdropProps {
  /** See `OverlayBackdrop`. */
  name?: string;
  /** Tailwind class of the shade over the blur. */
  shade?: string;
  /** What CSS `blur()` takes: 12 for `backdrop-blur-md`. */
  radius?: number;
  onPress?: () => void;
}

/** `OverlayBackdrop` with the page behind it out of focus (web: `bg-black/40 backdrop-blur-md`). */
export function BlurredBackdrop({ name, shade = "bg-black/40", radius = 12, onPress }: BlurredBackdropProps) {
  const overlayName = useOverlayName();
  return (
    <Transition name={name ?? overlayName} isOpen={!useOverlayClosing()} kind="fade" closedOpacity={0} duration={250}>
      <View collapsable={false} style={StyleSheet.absoluteFill}>
        <BackdropBlur radius={radius} fallbackColor="rgba(0,0,0,0.2)" />
        <Pressable className={`absolute inset-0 ${shade}`} onPress={onPress} accessibilityLabel="Close" />
      </View>
    </Transition>
  );
}
