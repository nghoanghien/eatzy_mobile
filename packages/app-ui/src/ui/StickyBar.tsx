import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

interface StickyBarProps {
  children: React.ReactNode;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Bar that stays at the top of a scrolling page. Its background fades out over the last 10%, so what scrolls
 * under it dissolves (web: `mask-image: linear-gradient(to bottom, black 90%, transparent)`).
 */
export function StickyBar({ children, className, style }: StickyBarProps) {
  return (
    <View className={className} style={style}>
      <LinearGradient
        colors={["#F7F7F7", "#F7F7F7", "rgba(247,247,247,0)"]}
        locations={[0, 0.9, 1]}
        style={StyleSheet.absoluteFill}
      />
      {children}
    </View>
  );
}
