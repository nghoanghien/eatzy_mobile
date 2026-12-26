import React from "react";
import { Text, View } from "react-native";
import { CheckCircle2 } from "@repo/ui";

/** Below the last one of a list that is long enough to scroll. */
export function EndOfList({ className = "py-12" }: { className?: string }) {
  return (
    <View className={`flex-row items-center justify-center gap-4 opacity-30 ${className}`}>
      <View className="h-px bg-gray-400 w-24" />
      <View className="items-center gap-2">
        <CheckCircle2 size={16} color="#9CA3AF" />
        <Text className="text-[14px] font-bold text-gray-400 uppercase font-anton tracking-wider">End of list</Text>
      </View>
      <View className="h-px bg-gray-400 w-24" />
    </View>
  );
}
