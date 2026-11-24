import React from "react";
import { Text, View } from "react-native";
import { AlertTriangle } from "@repo/ui";

const TONES = {
  red: { text: "text-red-500", ink: "#EF4444" },
  amber: { text: "text-orange-500", ink: "#F97316" },
};

/** What is wrong with what was typed, right below it. */
export const Notice = ({ tone = "red", children }: { tone?: keyof typeof TONES; children: string }) => (
  <View className="flex-row items-center gap-1.5 px-1">
    <AlertTriangle size={15} color={TONES[tone].ink} />
    <Text className={`flex-1 text-[13px] font-semibold ${TONES[tone].text}`}>{children}</Text>
  </View>
);
