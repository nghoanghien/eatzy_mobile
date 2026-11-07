import React from "react";
import { Text, View } from "react-native";
import { ImageWithFallback, Star } from "@repo/ui";
import { Reveal } from "@/components/ui/Reveal";
import { TapRipple } from "@/components/ui/TapRipple";
import { TwoColumns } from "@/components/ui/TwoColumns";
import { useOpenRestaurant } from "./useOpenRestaurant";
import { formatK } from "./MagazineHeader";
import type { MagazineLayoutProps } from "./MagazineLayout1";

/** Layout 10 — "Editorial pick": framed hero photo over a white title card, then a 2x2 dish grid. */
export default function MagazineLayout10({ restaurant, dishes }: MagazineLayoutProps) {
  const open = useOpenRestaurant(restaurant.slug);
  const top = dishes.slice(0, 4);

  return (
    <Reveal y={30} duration={800} margin={100} className="mb-16">
      <View className="overflow-hidden rounded-[40px] bg-white" style={{ borderWidth: 3, borderColor: "#000", boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)" }}>
        <View className="w-full" style={{ height: 300 }}>
          <ImageWithFallback
            src={restaurant.imageUrl ?? "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800"}
            placeholderMode="horizontal"
            className="w-full h-full"
            contentFit="cover"
          />
        </View>
        <View className="bg-white p-6">
          <View className="flex-row items-center gap-3 mb-6">
            <View className="w-12 h-1 bg-black" />
            <Text className="text-[10px] font-anton font-bold text-amber-600 uppercase tracking-[4px]">Editorial Pick</Text>
          </View>
          <Text className="text-4xl font-anton font-bold text-black uppercase tracking-tighter leading-9 mb-6">{restaurant.name}</Text>
          <View className="flex-row items-center gap-4 mb-8">
            <View className="flex-row items-center gap-1.5 bg-black px-3 py-1 rounded-xl">
              <Star size={16} color="#FBBF24" fill="#FBBF24" />
              <Text className="font-anton text-xl leading-5 text-white">{restaurant.rating}</Text>
            </View>
            <View className="h-6 w-px bg-gray-200" />
            <Text numberOfLines={1} className="flex-1 text-sm font-medium text-gray-400 italic">{restaurant.address}</Text>
          </View>
          <Text className="text-gray-500 text-sm font-medium leading-[23px] italic max-w-sm">&quot;{restaurant.description}&quot;</Text>
        </View>
      </View>

      <TapRipple onPress={open} className="mt-12">
        <TwoColumns gap={12} rowGap={32}>
        {top.map((d) => (
          <View key={d.id}>
            <View className="overflow-hidden rounded-[32px] border border-gray-100 bg-white" style={{ aspectRatio: 1, boxShadow: "0 8px 16px rgba(0,0,0,0.12)" }}>
              <ImageWithFallback src={d.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
              <View className="absolute top-4 right-4 bg-black/80 px-3 py-1.5 rounded-xl">
                <Text className="font-anton text-sm text-white">{formatK(d.price)}</Text>
              </View>
            </View>
            <View className="mt-4 px-2">
              <Text className="text-xl leading-5 font-anton font-bold text-black uppercase tracking-tight mb-2">{d.name}</Text>
              <Text numberOfLines={2} className="text-xs text-gray-400 font-medium leading-[19.5px]">{d.description}</Text>
            </View>
          </View>
        ))}
        </TwoColumns>
      </TapRipple>
    </Reveal>
  );
}
