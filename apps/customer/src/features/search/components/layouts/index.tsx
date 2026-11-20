import React from "react";
import { View } from "react-native";
import { MotiView } from "@repo/ui";
import type { RestaurantWithMenu } from "../../hooks/useSearch";
import MagazineLayout1 from "./MagazineLayout1";
import MagazineLayout2 from "./MagazineLayout2";
import MagazineLayout3 from "./MagazineLayout3";
import MagazineLayout4 from "./MagazineLayout4";

const LAYOUTS = [MagazineLayout1, MagazineLayout2, MagazineLayout3, MagazineLayout4] as const;

/**
 * Web ships 14 editorial layouts selected by `layoutType` (1-14). On phones they collapse to the
 * same 4 single-column compositions (hero / filmstrip / mosaic / menu list) — the type keeps cycling
 * through them so consecutive restaurants never look identical.
 */
export function MagazineItem({ item }: { item: RestaurantWithMenu }) {
  const { restaurant, dishes, menuCategories, layoutType, distance } = item;
  const Layout = LAYOUTS[(Math.max(layoutType, 1) - 1) % LAYOUTS.length];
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

export { MagazineLayout1, MagazineLayout2, MagazineLayout3, MagazineLayout4 };
