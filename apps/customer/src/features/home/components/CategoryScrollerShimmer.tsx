import React from "react";
import { View } from "react-native";
import { MotiView } from "@repo/ui";

export default function CategoryScrollerShimmer() {
  return (
    <View className="relative w-full overflow-hidden" style={{ height: 160 }}>
      <View className="absolute pb-12 left-0 right-0 bottom-2 flex-row items-end justify-center z-20">
        <View className="flex-row items-end" style={{ gap: 40 }}>
          {[1, 2, 3, 4, 5].map((i) => {
            const isCenter = i === 3;
            return (
              <View key={i} className="items-center" style={{ opacity: isCenter ? 1 : 0.6 }}>
                <MotiView
                  from={{ opacity: 0.6 }}
                  animate={{ opacity: 1 }}
                  transition={{ type: "timing", duration: 1200, loop: true, repeatReverse: true, delay: i * 100 }}
                  className="bg-white/20 rounded-2xl"
                  style={{ width: isCenter ? 120 : 80, height: isCenter ? 50 : 34 }}
                />
              </View>
            );
          })}
        </View>
      </View>
      <View className="absolute left-1/2 -ml-[1.4px] top-24">
        <MotiView
          from={{ opacity: 0.3 }}
          animate={{ opacity: 0.6 }}
          transition={{ type: "timing", duration: 1500, loop: true, repeatReverse: true }}
          className="w-[2.8px] h-12 bg-white/40 rounded-full"
        />
      </View>
    </View>
  );
}
