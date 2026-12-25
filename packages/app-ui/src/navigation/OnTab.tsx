import React, { type ReactNode } from "react";
import { Animated, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useTabShown } from "./useTabShown";

interface OnTabProps {
  tab: string;
  /** Whether the page change has been rendered: only then it takes touches. */
  isCurrent: boolean;
  /** Among what floats over the pages. */
  zIndex?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

/** What belongs to a page but floats over all of them. Comes and goes in the same frame as the page. */
export function OnTab({ tab, isCurrent, zIndex, style, children }: OnTabProps) {
  const shown = useTabShown(tab);
  return (
    // Nothing on this view may change: React would send the opacity it knows along, which is that of the page before
    <Animated.View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex, opacity: shown }]}>
      <View
        collapsable={false}
        pointerEvents={isCurrent ? "box-none" : "none"}
        importantForAccessibility={isCurrent ? "auto" : "no-hide-descendants"}
        style={[StyleSheet.absoluteFill, style]}
      >
        {children}
      </View>
    </Animated.View>
  );
}
