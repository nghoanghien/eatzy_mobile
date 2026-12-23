import React from "react";
import { StyleSheet, Text } from "react-native";
import { LoadingSpinner, Pressable, type LucideIcon } from "@repo/ui";

const LOOKS = {
  main: { back: "bg-lime-500", text: "text-white", ink: "#FFFFFF" },
  plain: { back: "bg-gray-100", text: "text-gray-900", ink: "#111827" },
  /** The same on the page itself, which is as light as that one is. */
  onPage: { back: "bg-[#E6E8EB]", text: "text-gray-900", ink: "#111827" },
  danger: { back: "bg-red-50", text: "text-red-600", ink: "#DC2626" },
} as const;

interface ButtonProps {
  label: string;
  onPress: () => void;
  look?: keyof typeof LOOKS;
  icon?: LucideIcon;
  isLoading?: boolean;
  disabled?: boolean;
  /** Takes the room that is left in its row. */
  isWide?: boolean;
}

export function Button({ label, onPress, look = "main", icon: Icon, isLoading, disabled, isWide = true }: ButtonProps) {
  const isOff = disabled || isLoading;
  const { back, text, ink } = LOOKS[look];
  return (
    <Pressable
      onPress={onPress}
      disabled={isOff}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isOff, busy: isLoading }}
      className={`h-14 flex-row items-center justify-center gap-2.5 rounded-3xl px-5 active:scale-[0.97] ${back} ${
        isWide ? "flex-1" : ""
      }`}
      style={[look === "main" && !disabled && styles.main, disabled && styles.off]}
    >
      <Text numberOfLines={1} className={`text-base font-bold tracking-tight ${text}`}>
        {label}
      </Text>
      {isLoading ? (
        <LoadingSpinner size={20} color={ink} />
      ) : Icon ? (
        <Icon size={18} color={ink} strokeWidth={2.6} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  main: { boxShadow: "0 8px 20px rgba(132,204,22,0.28)" },
  off: { opacity: 0.4 },
});
