import React from "react";
import { Pressable, StyleSheet } from "react-native";
import { MotiView, haptic } from "@repo/ui";

interface SettingsSwitchProps {
  active: boolean;
  onToggle: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
}

export default function SettingsSwitch({
  active,
  onToggle,
  disabled = false,
  accessibilityLabel,
}: SettingsSwitchProps) {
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
      className={`w-14 h-7 rounded-full justify-center relative shrink-0 ${
        active ? "bg-primary" : "bg-gray-200"
      } ${disabled ? "opacity-50" : ""}`}
    >
      <MotiView
        animate={{ translateX: active ? 28 : 4 }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
        style={styles.thumbShadow}
        className="w-5 h-5 bg-white rounded-full"
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  thumbShadow: {
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 3,
  },
});
