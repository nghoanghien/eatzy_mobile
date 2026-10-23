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

/** Pulse placeholder matching the magazine silhouette (web `MagazineLayout8Shimmer`). */
export function MagazineShimmer() {
  return (
    <View className="mb-8 gap-4">
      {[0.5, 0.9, 0.35].map((w, i) => (
        <MotiView
          key={i}
          from={{ opacity: 0.4 }}
          animate={{ opacity: 1 }}
          transition={{ type: "timing", duration: 900, loop: true, repeatReverse: true }}
          className="bg-gray-200 rounded-2xl"
          style={{ height: i === 1 ? 24 : 40, width: `${w * 100}%` }}
        />
      ))}
      <MotiView
        from={{ opacity: 0.4 }}
        animate={{ opacity: 1 }}
        transition={{ type: "timing", duration: 900, loop: true, repeatReverse: true }}
        className="bg-gray-200 rounded-[32px]"
        style={{ aspectRatio: 16 / 10 }}
      />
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
