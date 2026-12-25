import React from "react";
import { View } from "react-native";
import { MotiView } from "@repo/ui";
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

export function MagazineItem({ item }: { item: RestaurantWithMenu }) {
  const { restaurant, dishes, menuCategories, layoutType, distance } = item;
  const Layout = LAYOUTS[layoutType] ?? MagazineLayout1;
  return <Layout restaurant={restaurant} dishes={dishes} menuCategories={menuCategories} distance={distance} />;
}

const BARK = "rgba(139,115,85,0.3)";
const INK = "rgba(44,36,22,0.15)";
const SOIL = "rgba(90,74,58,0.15)";

/** Cream placeholder of the feed (web `MagazineLayout8Shimmer`). One animation for the whole block. */
export function MagazineShimmer() {
  return (
    <View className="mb-16 p-12 bg-[#F5E6D3]" style={{ opacity: 0.8 }}>
      <MotiView from={{ opacity: 0.55 }} animate={{ opacity: 1 }} transition={{ type: "timing", duration: 1000, loop: true }}>
        <View className="flex-row justify-between mb-6">
          <View className="h-3 w-24 rounded" style={{ backgroundColor: BARK }} />
          <View className="h-3 w-24 rounded" style={{ backgroundColor: BARK }} />
        </View>
        <View className="h-12 w-3/4 rounded self-center mb-10" style={{ backgroundColor: INK }} />
        <View className="gap-10">
          {[1, 2].map((item) => (
            <View key={item} className="gap-4">
              <View className="h-8 w-1/2 rounded" style={{ backgroundColor: INK }} />
              <View className="flex-row gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <View key={star} className="h-3 w-3 rounded-full bg-[#D4A574]/30" />
                ))}
              </View>
              <View className="bg-white/80" style={{ aspectRatio: 4 / 3, borderTopRightRadius: 64, borderBottomLeftRadius: 64 }} />
              <View className="gap-2">
                <View className="h-3 w-full rounded" style={{ backgroundColor: SOIL }} />
                <View className="h-3 w-2/3 rounded" style={{ backgroundColor: SOIL }} />
              </View>
            </View>
          ))}
        </View>
      </MotiView>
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
