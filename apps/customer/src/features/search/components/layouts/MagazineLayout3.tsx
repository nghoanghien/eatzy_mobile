import React from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ImageWithFallback, MotiView } from "@repo/ui";
import { MagazineHeader, formatK } from "./MagazineHeader";
import type { MagazineLayoutProps } from "./MagazineLayout1";

/** Layout 3 — Mosaic: staggered 2-column grid where every third tile spans the full width. */
export default function MagazineLayout3({ restaurant, dishes, distance }: MagazineLayoutProps) {
  const router = useRouter();
  const page = (Number(restaurant.id) % 50) + 1;
  const open = () => router.push(`/restaurants/${restaurant.slug}`);
  const items = dishes.slice(0, 5);
  if (items.length === 0) return null;

  return (
    <MotiView from={{ opacity: 0, translateY: 30 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: "timing", duration: 600 }} className="mb-8">
      <MagazineHeader restaurant={restaurant} distance={distance} page={page} />

      <View className="flex-row flex-wrap gap-3">
        {items.map((dish, idx) => {
          const wide = idx % 3 === 0;
          return (
            <Pressable key={dish.id} onPress={open} style={{ width: wide ? "100%" : "48%" }} className="active:opacity-85">
              <View className="overflow-hidden rounded-[28px] bg-gray-100" style={{ aspectRatio: wide ? 16 / 9 : 1 }}>
                <ImageWithFallback src={dish.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
                <View className="absolute top-3 left-3 bg-white/90 px-2.5 py-1 rounded-full">
                  <Text className="font-anton font-bold text-xs text-black">{formatK(dish.price)}</Text>
                </View>
              </View>
              <Text numberOfLines={1} className="mt-2 px-1 font-anton font-bold text-base text-black uppercase">{dish.name}</Text>
            </Pressable>
          );
        })}
      </View>
    </MotiView>
  );
}
