import React from "react";
import { View } from "react-native";
import { LoopView } from "@/components/ui/LoopView";

export default function CategoryScrollerShimmer() {
  return (
    <View className="relative w-full overflow-hidden" style={{ height: 160 }}>
      <View className="absolute pb-12 left-0 right-0 bottom-2 flex-row items-end justify-center z-20">
        <View className="flex-row items-end" style={{ gap: 40 }}>
          {[1, 2, 3, 4, 5].map((i) => {
            const isCenter = i === 3;
            return (
              <View key={i} className="items-center" style={{ opacity: isCenter ? 1 : 0.6 }}>
                <LoopView from={{ opacity: 0.6 }} to={{ opacity: 1 }} duration={1200} delay={i * 100} reverse>
                  <View
                    className="bg-white/20 rounded-2xl"
                    style={{ width: isCenter ? 120 : 80, height: isCenter ? 50 : 34 }}
                  />
                </LoopView>
              </View>
            );
          })}
        </View>
      </View>
      <View className="absolute left-1/2 -ml-[1.4px] top-24">
        <LoopView from={{ opacity: 0.3 }} to={{ opacity: 0.6 }} duration={1500} reverse>
          <View className="w-[2.8px] h-12 bg-white/40 rounded-full" />
        </LoopView>
      </View>
    </View>
  );
}
