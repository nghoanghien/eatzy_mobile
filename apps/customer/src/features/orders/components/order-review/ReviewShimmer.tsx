import React, { type ReactNode } from "react";
import { Easing, View, useWindowDimensions } from "react-native";
import { SweepLight } from "@/components/shimmer";
import { LoopView } from "@/components/ui/LoopView";

const EASE = Easing.bezier(0.4, 0, 0.6, 1);

/** Tailwind `animate-pulse` */
function Pulse({ className, children }: { className?: string; children?: ReactNode }) {
  return (
    <LoopView from={{ opacity: 1 }} to={{ opacity: 0.5 }} duration={1000} easing={EASE} reverse>
      <View className={className}>{children}</View>
    </LoopView>
  );
}

/** Placeholder with the outline of `ReviewCard`. */
export function ReviewShimmer({ variant }: { variant: "restaurant" | "driver" }) {
  const { width } = useWindowDimensions();
  return (
    <View
      className="bg-white/40 rounded-[40px] border border-white/40 overflow-hidden"
      style={{ boxShadow: "0 40px 100px rgba(0,0,0,0.05)" }}
    >
      {variant === "restaurant" ? (
        <Pulse className="h-36 bg-gray-200 rounded-[40px] p-5 justify-between overflow-hidden">
          <SweepLight width={width} color="rgba(255,255,255,0.2)" />
          <View className="flex-row justify-between items-start">
            <View className="w-24 h-6 bg-white/20 rounded-full" />
            <View className="w-10 h-10 rounded-2xl bg-white/10" />
          </View>
          <View>
            <View className="w-32 h-3 bg-white/20 rounded-full mb-2" />
            <View className="w-48 h-10 bg-white/30 rounded-lg" />
          </View>
        </Pulse>
      ) : (
        <Pulse className="h-36 bg-gray-900 rounded-[40px] p-5 flex-row items-center gap-4 overflow-hidden">
          <SweepLight width={width} color="rgba(255,255,255,0.1)" />
          <View className="w-20 h-20 rounded-full bg-white/10 border border-white/20" />
          <View className="flex-1">
            <View className="w-48 max-w-full h-10 bg-white/20 rounded-lg" />
            <View className="w-20 h-6 bg-lime-500/20 rounded-lg mt-3" />
          </View>
        </Pulse>
      )}
      <View className="bg-white p-4">
        <Pulse className="mb-4">
          <View className="w-40 h-8 bg-gray-100 rounded-lg mb-2" />
          <View className="w-64 h-3 bg-gray-50 rounded-full" />
        </Pulse>
        <View className="mb-4 p-3 bg-black/5 rounded-[28px]">
          <Pulse className="flex-row items-center justify-center gap-2">
            {[0, 1, 2, 3, 4].map((i) => (
              <View key={i} className="w-10 h-10 rounded-full bg-gray-100" />
            ))}
          </Pulse>
        </View>
        <Pulse>
          <View className="h-32 bg-gray-50 border-2 border-white rounded-[28px] mb-3" />
          <View className="h-14 rounded-[20px] bg-gray-100" />
        </Pulse>
      </View>
    </View>
  );
}
