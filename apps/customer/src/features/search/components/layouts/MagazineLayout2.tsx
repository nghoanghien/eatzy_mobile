import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ImageWithFallback, MotiView, ChevronRight } from "@repo/ui";
import { MagazineHeader, formatK } from "./MagazineHeader";
import type { MagazineLayoutProps } from "./MagazineLayout1";
import { Scrim } from "@/components/ui/Scrim";

/** Layout 2 — Filmstrip: wide cover image followed by a horizontally scrolling rail of dishes. */
export default function MagazineLayout2({ restaurant, dishes, distance }: MagazineLayoutProps) {
  const router = useRouter();
  const page = (Number(restaurant.id) % 50) + 1;
  const open = () => router.push(`/restaurants/${restaurant.slug}`);
  const cover = dishes[0];
  if (!cover) return null;

  return (
    <MotiView from={{ opacity: 0, translateY: 30 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: "timing", duration: 600 }} className="mb-8">
      <MagazineHeader restaurant={restaurant} distance={distance} page={page} />

      <Pressable onPress={open} className="overflow-hidden rounded-[32px] bg-gray-100 mb-5 active:opacity-90" style={{ aspectRatio: 4 / 3 }}>
        <ImageWithFallback src={restaurant.imageUrl ?? cover.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
        <View className="absolute bottom-0 left-0 right-0 p-5 pt-16">
          <Scrim to="t" from="rgba(0,0,0,0.75)" end="rgba(0,0,0,0)" />
          <Text numberOfLines={1} className="text-white font-anton font-bold text-2xl uppercase">{cover.name}</Text>
          <Text className="text-white/80 font-anton font-bold text-base">{formatK(cover.price)}</Text>
        </View>
      </Pressable>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 12 }}>
        {dishes.slice(1, 8).map((dish) => (
          <Pressable key={dish.id} onPress={open} className="w-36 active:opacity-80">
            <View className="w-36 h-36 overflow-hidden rounded-[24px] bg-gray-50 mb-2">
              <ImageWithFallback src={dish.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
            </View>
            <Text numberOfLines={1} className="font-anton font-bold text-sm text-black uppercase">{dish.name}</Text>
            <Text className="font-anton font-semibold text-amber-600">{formatK(dish.price)}</Text>
          </Pressable>
        ))}
        <Pressable onPress={open} className="w-24 h-36 rounded-[24px] bg-black items-center justify-center gap-2 active:scale-95">
          <ChevronRight size={22} color="#fff" />
          <Text className="text-white font-anton text-xs uppercase tracking-widest">Menu</Text>
        </Pressable>
      </ScrollView>
    </MotiView>
  );
}
