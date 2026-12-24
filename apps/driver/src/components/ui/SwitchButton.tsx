import React from "react";
import { Pressable, StyleSheet } from "react-native";
import { MotiView, haptic } from "@repo/ui";

export interface SwitchButtonProps {
  active: boolean;
  onToggle: () => void;
  disabled?: boolean;
  size?: "sm" | "md";
  accessibilityLabel?: string;
}

const SIZE_STYLES = {
  sm: {
    track: "w-12 h-6",
    thumb: "w-4 h-4",
    translateOn: 24,
    translateOff: 4,
  },
  md: {
    track: "w-14 h-7",
    thumb: "w-5 h-5",
    translateOn: 28,
    translateOff: 4,
  },
} as const;

export function SwitchButton({
  active,
  onToggle,
  disabled = false,
  size = "md",
  accessibilityLabel,
}: SwitchButtonProps) {
  const s = SIZE_STYLES[size];

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: active, disabled }}
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={() => {
        haptic.selection();
        onToggle();
      }}
      className={`${s.track} rounded-full justify-center relative shrink-0 ${
        active ? "bg-primary" : "bg-gray-200"
      } ${disabled ? "opacity-50" : ""}`}
    >
      <MotiView
        animate={{ translateX: active ? s.translateOn : s.translateOff }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
        style={styles.thumbShadow}
        className={`${s.thumb} bg-white rounded-full`}
      />
    </Pressable>
  );
}

export default SwitchButton;

const styles = StyleSheet.create({
  thumbShadow: {
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 3,
  },
});
