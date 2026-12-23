import React from "react";
import { Text, View } from "react-native";

export function dayLabel(date: Date) {
  const today = new Date();
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString("en-US", { month: "long", day: "numeric" });
}

/** Between the messages of two days. */
export const DayLabel = ({ children }: { children: string }) => (
  <View className="items-center my-6">
    <View
      className="bg-gray-100 px-4 py-1.5 rounded-full border-2 border-white/40"
      style={{ boxShadow: "0 0 12px rgba(0,0,0,0.1)" }}
    >
      <Text className="text-[13px] leading-[19px] font-bold text-gray-500 tracking-tight">{children}</Text>
    </View>
  </View>
);
