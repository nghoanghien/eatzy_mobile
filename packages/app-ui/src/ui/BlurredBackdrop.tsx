import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Pressable, Transition, useIsOtherOverlayOpen, useOverlayClosing, useOverlayName } from "@repo/ui";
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

/** By then the overlay is out of sight. */
const GONE_MS = 500;

/**
 * Whether it lies over another overlay. The blur is a picture of the page: it would hide what is open in between. The
 * answer stays the same for as long as the overlay can be seen.
 */
function useIsOnTop(name: string, isClosing: boolean) {
  const isOther = useIsOtherOverlayOpen(name);
  const [isOnTop, setIsOnTop] = useState(isOther);
  const [wasClosing, setWasClosing] = useState(isClosing);
  if (wasClosing !== isClosing) {
    setWasClosing(isClosing);
    if (!isClosing) setIsOnTop(isOther);
  }
  useEffect(() => {
    if (!isClosing) return;
    const timer = setTimeout(() => setIsOnTop(isOther), GONE_MS);
    return () => clearTimeout(timer);
  }, [isClosing, isOther]);
  return isOnTop;
}

/** `OverlayBackdrop` with the page behind it out of focus (web: `bg-black/40 backdrop-blur-md`). */
export function BlurredBackdrop({ name, shade = "bg-black/40", radius = 12, onPress }: BlurredBackdropProps) {
  const overlayName = useOverlayName();
  const isClosing = useOverlayClosing();
  const isOnTop = useIsOnTop(overlayName, isClosing);
  return (
    <Transition name={name ?? overlayName} isOpen={!isClosing} kind="fade" closedOpacity={0} duration={250}>
      <View collapsable={false} style={StyleSheet.absoluteFill}>
        {isOnTop ? null : <BackdropBlur radius={radius} fallbackColor="rgba(0,0,0,0.2)" />}
        <Pressable className={`absolute inset-0 ${shade}`} onPress={onPress} accessibilityLabel="Close" />
      </View>
    </Transition>
  );
}
