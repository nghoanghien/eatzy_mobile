import React from "react";
import { Text, View } from "react-native";
import type { LucideIcon } from "@repo/ui";

export const TONES = {
  green: { back: "#ECFCCB", front: "#3F6212", dot: "#65A30D" },
  amber: { back: "#FEF3C7", front: "#92400E", dot: "#D97706" },
  red: { back: "#FEE2E2", front: "#991B1B", dot: "#DC2626" },
  blue: { back: "#DBEAFE", front: "#1E40AF", dot: "#2563EB" },
  purple: { back: "#EDE9FE", front: "#5B21B6", dot: "#7C3AED" },
  gray: { back: "#F3F4F6", front: "#4B5563", dot: "#9CA3AF" },
} as const;

export type Tone = keyof typeof TONES;

/** What a state is called, and its color. */
export interface Label {
  label: string;
  tone: Tone;
}

/** State of something: always in words, the colour only helps. */
export const Pill = React.memo(function Pill({
  label,
  tone = "gray",
  icon: Icon,
}: {
  label: string;
  tone?: Tone;
  icon?: LucideIcon;
}) {
  const { back, front, dot } = TONES[tone];
  return (
    <View
      className="flex-row items-center gap-1.5 self-start rounded-full px-2.5 py-1"
      style={{ backgroundColor: back }}
    >
      {Icon ? (
        <Icon size={11} color={dot} strokeWidth={3} />
      ) : (
        <View className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: dot }} />
      )}
      <Text numberOfLines={1} className="text-[11px] font-bold" style={{ color: front }}>
        {label}
      </Text>
    </View>
  );
});
