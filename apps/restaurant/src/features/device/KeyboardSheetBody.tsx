import React from "react";
import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { useKeyboardInset } from "@repo/ui";

// Keep a sheet's scrollable body and action footer inside the visible area.
// Interactive keyboard behavior lifts the sheet, but does not shrink its body.
export function KeyboardSheetBody({
  height: contentHeight,
  children,
}: React.PropsWithChildren<{ height: number }>) {
  const { height: windowHeight } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const { height: keyboardHeight } = useKeyboardInset();
  const style = useAnimatedStyle(() => ({
    height: Math.max(
      0,
      Math.min(
        contentHeight,
        windowHeight - Math.abs(keyboardHeight.value) - top - 32,
      ),
    ),
  }));
  return <Animated.View style={style}>{children}</Animated.View>;
}
