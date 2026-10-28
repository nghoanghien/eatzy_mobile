import React from "react";
import { Text, View } from "react-native";
import type { Dish, MenuCategory, Restaurant } from "@repo/types";
import { ImageWithFallback, Star } from "@repo/ui";
import { Reveal } from "@/components/ui/Reveal";
import { TapRipple } from "@/components/ui/TapRipple";
import { TwoColumns } from "@/components/ui/TwoColumns";
import { useOpenRestaurant } from "./useOpenRestaurant";
import { MagazineHeader, formatK } from "./MagazineHeader";

export interface MagazineLayoutProps {
  restaurant: Restaurant;
  dishes: Dish[];
  menuCategories: MenuCategory[];
  distance?: number;
}

/** Layout 1 — Editorial hero: one large featured dish + a 2-column "selection of the day". */
export default function MagazineLayout1({ restaurant, dishes, distance }: MagazineLayoutProps) {
  const open = useOpenRestaurant(restaurant.slug);
  const featured = dishes[0];
  const sideDishes = dishes.slice(1, 5);
  const page = (Number(restaurant.id) % 50) + 1;
  if (!featured) return null;

  return (
    <Reveal y={30} duration={600} margin={100} className="mb-8">
      <MagazineHeader restaurant={restaurant} distance={distance} page={page} />

      <TapRipple onPress={open}>
        <View className="relative w-full overflow-hidden mb-4 rounded-[32px] bg-gray-100" style={{ aspectRatio: 16 / 10, boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)" }}>
          <ImageWithFallback src={featured.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
          <View className="absolute bottom-4 right-4 bg-white/90 px-4 py-3 rounded-[20px] border border-white/40 items-end">
            <Text className="text-[8px] font-anton font-bold text-gray-400 uppercase tracking-widest mb-0.5">Price Start From</Text>
            <View className="flex-row items-baseline gap-1">
              <Text className="text-xl font-anton font-bold text-black">{(featured.price / 1000).toFixed(0)}</Text>
              <Text className="text-xs font-anton font-bold text-gray-400">K</Text>
            </View>
          </View>
        </View>
        <View className="px-2 mb-8">
          <Text className="text-xl font-anton font-bold uppercase tracking-tight mb-2">{featured.name}</Text>
          <Text numberOfLines={2} className="text-gray-500 text-sm leading-[23px]">{featured.description}</Text>
        </View>

      <View className="flex-row items-center gap-4 mb-6">
        <Text className="text-[10px] uppercase tracking-[2.5px] text-black font-anton font-bold">Selection of the day</Text>
        <View className="h-px flex-1 bg-gray-200" />
      </View>

      <TwoColumns gap={16}>
        {sideDishes.map((dish, idx) => (
          <Reveal
            key={dish.id}
            x={20}
            delay={idx * 100}
          >
            <View className="gap-3">
              <View className="w-full overflow-hidden rounded-[20px] bg-gray-50" style={{ aspectRatio: 1 }}>
                <ImageWithFallback src={dish.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
              </View>
              <View className="px-1 gap-1">
                <Text numberOfLines={1} className="font-anton font-bold text-base leading-5 text-black uppercase">{dish.name}</Text>
                <View className="flex-row items-center justify-between">
                  <Text className="font-anton font-semibold text-base text-amber-600">{formatK(dish.price)}</Text>
                  {dish.rating ? (
                    <View className="flex-row items-center gap-1 px-1 py-0.5 bg-gray-100 rounded-lg">
                      <Star size={8} color="#F59E0B" fill="#F59E0B" />
                      <Text className="text-[9px] font-anton font-bold text-gray-500">{dish.rating}</Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </View>
          </Reveal>
        ))}
      </TwoColumns>

      <View className="mt-6 py-4 bg-black rounded-[20px] items-center">
        <Text className="text-white font-anton font-bold uppercase tracking-[2.4px] text-xs">Discover Menu</Text>
      </View>
      </TapRipple>
    </Reveal>
  );
}
