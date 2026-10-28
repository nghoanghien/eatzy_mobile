import React from "react";
import { Text, View } from "react-native";
import { ImageWithFallback } from "@repo/ui";
import { Reveal } from "@/components/ui/Reveal";
import { TapRipple } from "@/components/ui/TapRipple";
import { useOpenRestaurant } from "./useOpenRestaurant";
import { formatK } from "./MagazineHeader";
import type { MagazineLayoutProps } from "./MagazineLayout1";

/** Layout 9 — "Restaurant feature": full-width lead photo above a floating white card listing three plates. */
export default function MagazineLayout9({ restaurant, dishes, menuCategories }: MagazineLayoutProps) {
  const open = useOpenRestaurant(restaurant.slug);
  const lead = dishes[0];
  const others = dishes.slice(1, 4);
  const catMap = Object.fromEntries((menuCategories || []).map((c) => [c.id, c.name]));

  return (
    <Reveal
      x={30}
      duration={800} margin={100}
      className="mb-16 overflow-hidden rounded-[40px] bg-white border border-gray-100"
      style={{ boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)" }}
    >
      <TapRipple onPress={open}>
        <View className="w-full bg-gray-100" style={{ height: 300 }}>
          <ImageWithFallback src={lead?.imageUrl || ""} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
        </View>

        <View className="bg-white/95 p-8">
          <View className="mb-6">
            <View className="flex-row items-center gap-3 mb-3">
              <View className="w-10 h-1 bg-black" />
              <Text className="text-[10px] font-anton font-bold text-amber-600 uppercase tracking-[3px]">Restaurant Feature</Text>
            </View>
            <Text className="text-4xl font-anton font-bold text-black uppercase tracking-tighter leading-9 mb-4">{restaurant.name}</Text>
            {restaurant.address ? (
              <View className="pb-4" style={{ borderBottomWidth: 1, borderBottomColor: "#F3F4F6" }}>
                <Text numberOfLines={1} className="text-sm font-medium text-gray-500 italic">{restaurant.address}</Text>
              </View>
            ) : null}
          </View>

          <View className="gap-10">
            {others.map((d) => (
              <View key={d.id} className="flex-row items-start gap-4">
                <View className="w-16 h-16 overflow-hidden rounded-[24px] border border-gray-100 bg-gray-50 mt-1">
                  <ImageWithFallback src={d.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
                </View>
                <View className="flex-1">
                  <Text className="text-xl leading-5 font-anton font-bold text-black uppercase tracking-tight mb-4">{d.name}</Text>
                  <Text className="text-[10px] text-gray-400 font-anton uppercase tracking-widest">{catMap[d.menuCategoryId] || "Main Plate"}</Text>
                </View>
                <Text className="text-2xl font-anton font-bold text-black ml-4">{formatK(d.price)}</Text>
              </View>
            ))}
          </View>
        </View>
      </TapRipple>
    </Reveal>
  );
}
