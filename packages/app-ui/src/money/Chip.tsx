import React from "react";
import { Text } from "react-native";
import { ChevronDown, Pressable } from "@repo/ui";

interface ChipProps {
  label: string;
  isOn: boolean;
  /** Opens something. */
  hasMore?: boolean;
  onPress: () => void;
}

/** One of a few ways to look at the page. */
export const Chip = ({ label, isOn, hasMore, onPress }: ChipProps) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={{ selected: isOn }}
    className={`h-11 shrink flex-row items-center gap-1.5 rounded-full border px-5 active:scale-95 ${
      isOn ? "border-[#1A1A1A] bg-[#1A1A1A]" : "border-gray-200 bg-white"
    }`}
  >
    <Text numberOfLines={1} className={`shrink text-[13px] font-bold ${isOn ? "text-white" : "text-gray-600"}`}>
      {label}
    </Text>
    {hasMore ? <ChevronDown size={15} color={isOn ? "#A3E635" : "#9CA3AF"} strokeWidth={2.6} /> : null}
  </Pressable>
);
