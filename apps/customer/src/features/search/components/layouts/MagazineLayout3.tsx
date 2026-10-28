import React from "react";
import { Text, View } from "react-native";
import { ImageWithFallback, Star } from "@repo/ui";
import { Reveal } from "@/components/ui/Reveal";
import { TapRipple } from "@/components/ui/TapRipple";
import { TwoColumns } from "@/components/ui/TwoColumns";
import { useOpenRestaurant } from "./useOpenRestaurant";
import { formatK } from "./MagazineHeader";
import type { MagazineLayoutProps } from "./MagazineLayout1";

/** Layout 3 — "Signature Showcase": hero dish with floating price card + a three-dish strip under a heavy rule. */
export default function MagazineLayout3({ restaurant, dishes }: MagazineLayoutProps) {
  const open = useOpenRestaurant(restaurant.slug);
  const hero = dishes[0];
  const secondary = dishes.slice(1, 4);
  if (!hero) return null;

  return (
    <Reveal y={30} duration={600} margin={100} className="mb-12">
      <TapRipple onPress={open}>
        <View className="flex-row items-center mb-4">
          <View className="w-12 h-[2px] bg-amber-500 mr-4" />
          <Text className="text-[10px] text-amber-600 font-anton font-bold uppercase tracking-[4px]">Signature Showcase</Text>
        </View>

        <View className="mb-4">
          <View className="flex-row items-center gap-4 mb-3">
            <Text numberOfLines={2} className="flex-shrink text-2xl font-anton font-bold text-black uppercase tracking-tight">{restaurant.name}</Text>
            <View className="px-3 py-1 bg-black rounded-xl flex-row items-center gap-1.5">
              <Star size={16} color="#FBBF24" fill="#FBBF24" />
              <Text className="font-anton text-lg leading-[18px] text-white">{restaurant.rating}</Text>
            </View>
          </View>
          <Text className="text-gray-500 text-sm font-medium leading-[23px] max-w-sm">{restaurant.description}</Text>
        </View>

        {/* Hero dish */}
        <View className="w-full overflow-hidden mb-8 rounded-[40px] bg-gray-100" style={{ aspectRatio: 5 / 6, boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)" }}>
          <ImageWithFallback src={hero.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
          <View className="absolute bottom-4 left-4 right-4 p-5 bg-white/90 rounded-[32px] border border-white/20" style={{ boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)" }}>
            <View className="flex-row items-center justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-[10px] font-anton font-bold text-amber-600 uppercase tracking-widest mb-1">Hero Dish</Text>
                <Text numberOfLines={2} className="text-xl font-anton font-bold text-black uppercase tracking-tight">{hero.name}</Text>
              </View>
              <Text className="text-2xl leading-6 font-anton font-bold text-black">{formatK(hero.price)}</Text>
            </View>
            <Text numberOfLines={2} className="mt-2 text-gray-500 text-xs font-medium leading-[19.5px]">{hero.description}</Text>
          </View>
        </View>

        {/* Secondary strip */}
        <View className="mt-4 pt-6" style={{ borderTopWidth: 3, borderTopColor: "#000" }}>
          <TwoColumns gap={12} rowGap={16}>
          {secondary.map((d, idx) => (
            <Reveal
              key={d.id}
              y={30}
              delay={idx * 100}
              >
              <View className="w-full overflow-hidden mb-2 rounded-[32px] border border-gray-100 bg-white" style={{ aspectRatio: 1, boxShadow: "0 8px 16px rgba(0,0,0,0.12)" }}>
                <ImageWithFallback src={d.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
                <View className="absolute bottom-4 right-4 bg-black/80 px-3 py-1.5 rounded-xl">
                  <Text className="font-anton text-sm text-white">{formatK(d.price)}</Text>
                </View>
              </View>
              <Text className="font-anton font-bold text-lg text-black uppercase tracking-tight px-2 mb-1">{d.name}</Text>
              <Text numberOfLines={2} className="text-gray-500 text-xs font-medium px-2">{d.description}</Text>
            </Reveal>
          ))}
          </TwoColumns>
        </View>
      </TapRipple>
    </Reveal>
  );
}
