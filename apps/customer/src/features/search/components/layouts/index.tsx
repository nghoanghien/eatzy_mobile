import React, { memo } from "react";
import { View } from "react-native";
import type { RestaurantWithMenu } from "../../hooks/useSearch";
import MagazineLayout1 from "./MagazineLayout1";
import MagazineLayout2 from "./MagazineLayout2";
import MagazineLayout3 from "./MagazineLayout3";
import MagazineLayout4 from "./MagazineLayout4";
import MagazineLayout5 from "./MagazineLayout5";
import MagazineLayout6 from "./MagazineLayout6";
import MagazineLayout7 from "./MagazineLayout7";
import MagazineLayout8 from "./MagazineLayout8";
import MagazineLayout9 from "./MagazineLayout9";
import MagazineLayout10 from "./MagazineLayout10";
import MagazineLayout11 from "./MagazineLayout11";
import { ShimmerBox } from "@/components/shimmer";

/** Same `layoutType` → component mapping as the web `renderLayout` switch (1-11, default 1). */
const LAYOUTS: Record<number, React.ComponentType<React.ComponentProps<typeof MagazineLayout1>>> = {
  1: MagazineLayout1,
  2: MagazineLayout2,
  3: MagazineLayout3,
  4: MagazineLayout4,
  5: MagazineLayout5,
  6: MagazineLayout6,
  7: MagazineLayout7,
  8: MagazineLayout8,
  9: MagazineLayout9,
  10: MagazineLayout10,
  11: MagazineLayout11,
};

export const MagazineItem = memo(function MagazineItem({ item }: { item: RestaurantWithMenu }) {
  const { restaurant, dishes, menuCategories, layoutType, distance } = item;
  const Layout = LAYOUTS[layoutType] ?? MagazineLayout1;
  return <Layout restaurant={restaurant} dishes={dishes} menuCategories={menuCategories} distance={distance} />;
});

/** Cream placeholder of the feed (web `MagazineLayout8Shimmer`). */
export function MagazineShimmer() {
  return (
    <View className="mb-16 p-12 bg-[#F5E6D3]" style={{ opacity: 0.8 }}>
      <View className="flex-row justify-between mb-6">
        <ShimmerBox tone="bark" className="h-3 w-24 rounded" />
        <ShimmerBox tone="bark" className="h-3 w-24 rounded" />
      </View>
      <ShimmerBox tone="ink" className="h-12 w-3/4 rounded self-center mb-10" />
      <View className="gap-10">
        {[1, 2, 3, 4].map((item) => (
          <View key={item} className="gap-4">
            <ShimmerBox tone="ink" className="h-8 w-1/2 rounded" />
            <View className="flex-row gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <View key={star} className="h-3 w-3 rounded-full bg-[#D4A574]/30" />
              ))}
            </View>
            <ShimmerBox
              tone="paper"
              style={{
                aspectRatio: 4 / 3,
                borderTopRightRadius: 64,
                borderBottomLeftRadius: 64,
                boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1)",
              }}
            />
            <View className="gap-2">
              <ShimmerBox tone="soil" className="h-3 w-full rounded" />
              <ShimmerBox tone="soil" className="h-3 w-2/3 rounded" />
            </View>
          </View>
        ))}
      </View>
      <View className="mt-12 pt-8 border-t border-[#D4A574]/30 items-center">
        <ShimmerBox tone="bark" className="h-3 w-48 rounded" />
      </View>
    </View>
  );
}

export {
  MagazineLayout1,
  MagazineLayout2,
  MagazineLayout3,
  MagazineLayout4,
  MagazineLayout5,
  MagazineLayout6,
  MagazineLayout7,
  MagazineLayout8,
  MagazineLayout9,
  MagazineLayout10,
  MagazineLayout11,
};
