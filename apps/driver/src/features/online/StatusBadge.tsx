import React from "react";
import { Text, View } from "react-native";
import { LoopView, webTiming } from "@repo/app-ui";
import { MotiView } from "@repo/ui";

/** In words what the button next to it shows. */
export function StatusBadge({ isOnline, isChecking }: { isOnline: boolean; isChecking: boolean }) {
  return (
    <MotiView
      key={isChecking ? "checking" : isOnline ? "online" : "offline"}
      from={{ opacity: 0, translateY: 10 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={webTiming(250)}
      className={`flex-row items-center gap-2 self-start rounded-xl border bg-white px-3 py-2 ${
        isOnline && !isChecking ? "border-emerald-200" : "border-gray-200"
      }`}
      style={{ boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1)" }}
    >
      {isChecking ? (
        <LoopView from={{ opacity: 1 }} to={{ opacity: 0.4 }} duration={1000} reverse>
          <View className="h-2 w-2 rounded-full bg-gray-300" />
        </LoopView>
      ) : (
        <View className={`h-2 w-2 rounded-full ${isOnline ? "bg-emerald-500" : "bg-red-500"}`} />
      )}
      <Text className={`text-sm font-bold ${isChecking ? "text-gray-400" : "text-[#1A1A1A]"}`}>
        {isChecking ? "Checking your status…" : isOnline ? "You are online." : "You are offline."}
      </Text>
    </MotiView>
  );
}
