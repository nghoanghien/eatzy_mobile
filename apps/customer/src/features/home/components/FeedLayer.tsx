import React, { useRef } from "react";
import { StyleSheet, useWindowDimensions } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { PageVisibleContext, useIsPageVisible } from "@/components/ui/pageVisibility";
import { useIdleReady } from "@/hooks/useIdleReady";

interface Props {
  isShown: boolean;
  /** 0: below the screen, 1: over Home. */
  progress: SharedValue<number>;
  children: React.ReactNode;
}

/** The page that slides up over Home. Built ahead, out of sight: building it at the tap held the slide back. */
export function FeedLayer({ isShown, progress, children }: Props) {
  const { height } = useWindowDimensions();
  const isPageVisible = useIsPageVisible();
  const isPrepared = useIdleReady(3000);
  const wasShown = useRef(false);
  if (isShown) wasShown.current = true;

  const slide = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * height }],
  }));

  if (!isPrepared && !wasShown.current) return null;
  return (
    <Animated.View
      style={[styles.layer, slide]}
      pointerEvents={isShown ? "auto" : "none"}
      accessibilityElementsHidden={!isShown}
      importantForAccessibility={isShown ? "auto" : "no-hide-descendants"}
    >
      <PageVisibleContext.Provider value={isPageVisible && isShown}>{children}</PageVisibleContext.Provider>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFillObject, zIndex: 40, backgroundColor: "#F7F7F7" },
});
