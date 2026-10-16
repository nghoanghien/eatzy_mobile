import React from "react";
import { Text, View } from "react-native";
import type { Restaurant } from "@repo/types";
import { Star } from "@repo/ui";

interface MagazineHeaderProps {
  restaurant: Restaurant;
  distance?: number;
  /** Stable page number shown in the editorial pill. */
  page: number;
}

/** Editorial restaurant header shared by every magazine layout: page pill · category tag · title · rating. */
export function MagazineHeader({ restaurant, distance, page }: MagazineHeaderProps) {
  return (
    <View className="mb-6">
      <View className="flex-row items-center justify-between mb-6">
        <View className="flex-row items-center gap-3">
          <View className="px-3 py-1 bg-black rounded-full">
            <Text className="text-white text-[10px] font-anton font-bold tracking-[2px]">P.{page}</Text>
          </View>
          <View className="h-px w-12 bg-gray-200" />
        </View>
        <View className="bg-gray-50 px-4 py-1.5 rounded-full border border-gray-100">
          <Text className="text-[11px] text-gray-400 font-anton font-bold uppercase tracking-[3px]">
            {restaurant.categories?.[0]?.name || "RESTAURANT"}
          </Text>
        </View>
      </View>

      <View className="flex-row items-start justify-between gap-3 mb-4">
        <Text
          numberOfLines={3}
          className="flex-1 text-3xl font-anton font-bold text-black uppercase"
          style={{ lineHeight: 30, letterSpacing: -0.8 }}
        >
          {restaurant.name}
        </Text>
        <View className="items-end gap-2">
          <View className="flex-row items-center gap-2 bg-amber-50 px-3 py-1.5 rounded-2xl border border-amber-100/50">
            <Star size={16} color="#F59E0B" fill="#F59E0B" />
            <Text className="font-anton text-xl text-amber-900">{restaurant.rating}</Text>
          </View>
          {distance !== undefined && (
            <Text className="text-[10px] font-anton font-bold text-gray-400 tracking-widest uppercase">
              {distance < 1 ? `${Math.round(distance * 1000)}M` : `${distance.toFixed(1)}KM`} AWAY
            </Text>
          )}
        </View>
      </View>

      {restaurant.description ? (
        <Text numberOfLines={3} className="text-sm text-gray-500 leading-5 font-medium">
          {restaurant.description}
        </Text>
      ) : null}
    </View>
  );
}

export function formatK(price: number) {
  return `${(price / 1000).toFixed(0)}K`;
}
