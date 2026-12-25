import React from "react";
import { View } from "react-native";
import { MotiView } from "@repo/ui";

/** Placeholder with the outline of `ReviewCard`. */
export function ReviewShimmer({ variant }: { variant: "restaurant" | "driver" }) {
  return (
    <View
      className="bg-white/40 rounded-[40px] border border-white/40 overflow-hidden"
      style={{ boxShadow: "0 40px 100px rgba(0,0,0,0.05)" }}
    >
      <MotiView
        from={{ opacity: 1 }}
        animate={{ opacity: 0.5 }}
        transition={{ type: "timing", duration: 1000, loop: true, repeatReverse: true }}
      >
        {variant === "restaurant" ? (
          <View className="h-36 bg-gray-200 rounded-[40px] p-5 justify-between">
            <View className="flex-row justify-between items-start">
              <View className="w-24 h-6 bg-white/20 rounded-full" />
              <View className="w-10 h-10 rounded-2xl bg-white/10" />
            </View>
            <View>
              <View className="w-32 h-3 bg-white/20 rounded-full mb-2" />
              <View className="w-48 h-10 bg-white/30 rounded-lg" />
            </View>
          </View>
        ) : (
          <View className="h-36 bg-gray-900 rounded-[40px] p-5 flex-row items-center gap-4">
            <View className="w-20 h-20 rounded-full bg-white/10 border border-white/20" />
            <View className="flex-1">
              <View className="w-48 max-w-full h-10 bg-white/20 rounded-lg" />
              <View className="w-20 h-6 bg-lime-500/20 rounded-lg mt-3" />
            </View>
          </View>
        )}
        <View className="bg-white p-4">
          <View className="w-40 h-8 bg-gray-100 rounded-lg mb-2" />
          <View className="w-64 h-3 bg-gray-50 rounded-full mb-4" />
          <View className="flex-row items-center justify-center gap-2 mb-4 p-3 bg-black/5 rounded-[28px]">
            {[0, 1, 2, 3, 4].map((i) => (
              <View key={i} className="w-10 h-10 rounded-full bg-gray-100" />
            ))}
          </View>
          <View className="h-32 bg-gray-50 rounded-[28px] mb-3" />
          <View className="h-14 rounded-[20px] bg-gray-100" />
        </View>
      </MotiView>
    </View>
  );
}
