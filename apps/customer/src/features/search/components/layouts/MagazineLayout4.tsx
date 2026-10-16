import React from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ImageWithFallback, MotiView, Star } from "@repo/ui";
import { MagazineHeader, formatK } from "./MagazineHeader";
import type { MagazineLayoutProps } from "./MagazineLayout1";

/** Layout 4 — Menu list: numbered rows with thumbnail, description and price (menu-card feel). */
export default function MagazineLayout4({ restaurant, dishes, distance }: MagazineLayoutProps) {
  const router = useRouter();
  const page = (Number(restaurant.id) % 50) + 1;
  const open = () => router.push(`/restaurants/${restaurant.slug}`);
  if (dishes.length === 0) return null;

  return (
    <MotiView from={{ opacity: 0, translateY: 30 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: "timing", duration: 600 }} className="mb-8">
      <MagazineHeader restaurant={restaurant} distance={distance} page={page} />

      <View className="rounded-[32px] bg-white border border-gray-100 p-3 gap-1" style={{ shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 20, elevation: 2 }}>
        {dishes.slice(0, 5).map((dish, idx) => (
          <Pressable key={dish.id} onPress={open} className="flex-row items-center gap-3 p-2 rounded-[20px] active:bg-gray-50">
            <Text className="w-6 text-center font-anton text-lg text-gray-300">{String(idx + 1).padStart(2, "0")}</Text>
            <View className="w-16 h-16 overflow-hidden rounded-[18px] bg-gray-50">
              <ImageWithFallback src={dish.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
            </View>
            <View className="flex-1 min-w-0">
              <Text numberOfLines={1} className="font-anton font-bold text-base text-black uppercase">{dish.name}</Text>
              <Text numberOfLines={2} className="text-xs text-gray-400 leading-4">{dish.description}</Text>
            </View>
            <View className="items-end gap-1">
              <Text className="font-anton font-semibold text-base text-amber-600">{formatK(dish.price)}</Text>
              {dish.rating ? (
                <View className="flex-row items-center gap-1">
                  <Star size={9} color="#F59E0B" fill="#F59E0B" />
                  <Text className="text-[9px] font-anton font-bold text-gray-500">{dish.rating}</Text>
                </View>
              ) : null}
            </View>
          </Pressable>
        ))}
      </View>

      <Pressable onPress={open} className="mt-4 py-4 bg-black rounded-[20px] items-center active:scale-[0.98]">
        <Text className="text-white font-anton font-bold uppercase tracking-[3px] text-xs">Discover Menu</Text>
      </Pressable>
    </MotiView>
  );
}
