import React from "react";
import { Text } from "react-native";
import { LoadingSpinner, Pressable, type LucideIcon } from "@repo/ui";

const LOOKS = {
  main: { back: "bg-[#1A1A1A]", text: "text-white", ink: "#FFFFFF" },
  lime: { back: "bg-lime-400", text: "text-[#1A2E05]", ink: "#1A2E05" },
  plain: { back: "bg-gray-100", text: "text-gray-900", ink: "#111827" },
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
      className={`h-14 flex-row items-center justify-center gap-2 rounded-[20px] px-5 active:scale-[0.97] ${back} ${
        isWide ? "flex-1" : ""
      }`}
      style={disabled ? { opacity: 0.4 } : undefined}
    >
      {isLoading ? (
        <LoadingSpinner size={20} color={ink} />
      ) : Icon ? (
        <Icon size={18} color={ink} strokeWidth={2.5} />
      ) : null}
      <Text numberOfLines={1} className={`text-[15px] font-bold ${text}`}>
        {label}
      </Text>
    </Pressable>
  );
}
