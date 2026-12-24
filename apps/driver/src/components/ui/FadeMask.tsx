import React from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import MaskedView from "@react-native-masked-view/masked-view";
import { LinearGradient } from "expo-linear-gradient";

interface FadeMaskProps {
  children: React.ReactNode;
  /** Where the content starts fading to transparent (0-1). Web uses 90%. */
  from?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Native `mask-image: linear-gradient(to bottom, black 90%, transparent)`:
 * the children fade out toward the bottom edge so content scrolling under a sticky header dissolves smoothly.
 */
export function FadeMask({ children, from = 0.9, style }: FadeMaskProps) {
  return (
    <MaskedView
      style={style}
      maskElement={
        <LinearGradient
          colors={["#000", "#000", "rgba(0, 0, 0, 0)"]}
          locations={[0, from, 1]}
          style={{ flex: 1 }}
        />
      }
    >
      <View style={{ flex: 1 }}>{children}</View>
    </MaskedView>
  );
}
