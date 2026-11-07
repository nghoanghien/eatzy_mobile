import React from "react";
import { Text, View } from "react-native";
import type { Dish } from "@repo/types";
import { ImageWithFallback, Star } from "@repo/ui";
import { Reveal } from "@/components/ui/Reveal";
import { TapRipple } from "@/components/ui/TapRipple";
import { useOpenRestaurant } from "./useOpenRestaurant";
import { formatK } from "./MagazineHeader";
import type { MagazineLayoutProps } from "./MagazineLayout1";

function DishTile({ dish, index, delay }: { dish: Dish; index: number; delay: number }) {
  return (
    <Reveal y={30} delay={delay}>
      <View className="w-full overflow-hidden mb-4 rounded-[28px] bg-gray-50 border border-gray-100" style={{ aspectRatio: 4 / 5, boxShadow: "0 8px 16px rgba(0,0,0,0.12)" }}>
        <ImageWithFallback src={dish.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
      </View>
      <View className="gap-1 px-1">
        <View className="flex-row items-center justify-between">
          <Text className="text-[10px] font-anton font-bold text-gray-300">#{String(index + 1).padStart(2, "0")}</Text>
          <Text className="font-anton font-semibold text-lg text-amber-600">{formatK(dish.price)}</Text>
        </View>
        <Text numberOfLines={1} className="text-lg font-anton font-bold uppercase tracking-tight text-black">{dish.name}</Text>
        <Text numberOfLines={2} className="text-gray-500 text-xs font-medium leading-[19.5px]">{dish.description}</Text>
      </View>
    </Reveal>
  );
}

/** Layout 2 — Asymmetric two-column editorial grid with a bordered "masterpiece venue" card. */
export default function MagazineLayout2({ restaurant, dishes }: MagazineLayoutProps) {
  const open = useOpenRestaurant(restaurant.slug);

  // Hide a dangling single dish in the last row (web rule)
  const effective = dishes.length > 1 && dishes.length % 3 === 1 ? dishes.slice(0, -1) : dishes;
  const col1 = effective.filter((_, i) => i % 3 === 0);
  const col2 = effective.filter((_, i) => i % 3 === 1);
  const pageNo = (Number(restaurant.id) % 99) + 1;

  return (
    <Reveal y={30} duration={600} margin={100} className="mb-16">
      {/* Page header */}
      <View className="flex-row items-end gap-3 mb-6">
        <Text className="text-5xl font-anton font-bold text-gray-100" style={{ lineHeight: 33.6 }}>{pageNo}</Text>
        <View className="flex-1 pb-0.5">
          <View className="h-px bg-black/5 mb-1.5" />
          <Text className="text-[8px] text-gray-300 font-anton font-bold uppercase tracking-[4.8px]">Current Selection</Text>
        </View>
      </View>

      {/* Venue card */}
      <View className="mb-12">
        <View
          className="bg-white p-6 rounded-[28px] overflow-hidden"
          style={{ borderWidth: 2.5, borderColor: "#000", boxShadow: "15px 15px 0px 0px rgba(0,0,0,0.02)" }}
        >
          <View className="absolute -top-24 -right-24 w-64 h-64 bg-amber-100/30 rounded-full" />
          <View className="flex-row items-center gap-2.5 mb-2">
            <View className="w-8 h-px bg-amber-500/60" />
            <Text className="text-[9px] font-anton font-bold tracking-[1.8px] text-amber-600/80 uppercase">Masterpiece Venue</Text>
          </View>
          <Text className="text-3xl font-anton font-bold text-black uppercase tracking-tighter mb-4" style={{ lineHeight: 25.5 }}>
            {restaurant.name}
          </Text>
          <Text numberOfLines={2} className="text-gray-400 text-base font-medium italic leading-[26px] mb-6">
            &quot;{restaurant.description}&quot;
          </Text>
          <View className="items-center gap-1.5 bg-black p-5 rounded-[28px]" style={{ transform: [{ rotate: "2deg" }], boxShadow: "0 8px 20px rgba(0,0,0,0.25)" }}>
            <Star size={24} color="#FBBF24" fill="#FBBF24" />
            <Text className="text-3xl leading-[30px] font-anton font-bold text-white">{restaurant.rating}</Text>
            <Text className="text-[8px] uppercase font-anton tracking-widest text-white/50">Rating Score</Text>
          </View>
        </View>
      </View>

      <TapRipple onPress={open} className="flex-row gap-2">
        <View className="flex-1 gap-10">
          {col1.map((d) => (
            <DishTile key={d.id} dish={d} index={dishes.indexOf(d)} delay={dishes.indexOf(d) * 100} />
          ))}
        </View>
        <View className="flex-1 gap-10">
          {col2.map((d) => (
            <DishTile key={d.id} dish={d} index={dishes.indexOf(d)} delay={dishes.indexOf(d) * 100} />
          ))}
        </View>
      </TapRipple>
    </Reveal>
  );
}
