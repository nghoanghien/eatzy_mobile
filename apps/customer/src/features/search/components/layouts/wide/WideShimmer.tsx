import React from "react";
import { View } from "react-native";
import { ShimmerBox } from "@repo/app-ui";
import { useFeedSize } from "./parts";

const PLATE = { aspectRatio: 4 / 3, borderTopRightRadius: 90, borderBottomLeftRadius: 90 };

/** What stands in the feed of a tablet while it loads: the cream panel of layout 11. */
export function WideShimmer() {
  const { isBroad } = useFeedSize();
  return (
    <View className="mb-24 rounded-[56px] bg-[#F5E6D3]" style={{ opacity: 0.8, padding: isBroad ? 72 : 40, gap: 56 }}>
      <View className="flex-row items-end justify-between border-b border-[#D4A574]/30 pb-8">
        <View className="flex-1 gap-5">
          <ShimmerBox tone="bark" className="h-3 w-40 rounded" />
          <ShimmerBox tone="ink" className="h-16 w-3/5 rounded-2xl" />
        </View>
        <ShimmerBox tone="paper" className="h-12 w-28 rounded-2xl" />
      </View>
      {[0, 1].map((row) => (
        <View key={row} className="flex-row" style={{ gap: isBroad ? 72 : 36 }}>
          {[0, 1].map((column) => (
            <View key={column} className="flex-1 gap-4">
              <ShimmerBox tone="paper" style={PLATE} />
              <View className="mt-2 gap-3 px-4">
                <ShimmerBox tone="ink" className="h-8 w-3/4 rounded-xl" />
                <ShimmerBox tone="soil" className="h-3 w-full rounded" />
                <ShimmerBox tone="soil" className="h-3 w-2/3 rounded" />
              </View>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}
