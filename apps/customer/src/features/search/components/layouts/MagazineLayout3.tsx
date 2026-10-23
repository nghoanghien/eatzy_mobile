import React from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ImageWithFallback, MotiView, Star, useLoading } from "@repo/ui";
import { Scrim } from "@/components/ui/Scrim";
import { formatK } from "./MagazineHeader";
import type { MagazineLayoutProps } from "./MagazineLayout1";

/** Layout 3 — "Signature Showcase": hero dish with floating price card + a three-dish strip under a heavy rule. */
export default function MagazineLayout3({ restaurant, dishes, menuCategories }: MagazineLayoutProps) {
  const router = useRouter();
  const { show } = useLoading();
  const hero = dishes[0];
  const secondary = dishes.slice(1, 4);
  if (!hero) return null;

  const open = () => {
    show("Opening restaurant details");
    setTimeout(() => router.push(`/restaurants/${restaurant.slug}`), 300);
  };

  return (
    <MotiView from={{ opacity: 0, translateY: 30 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: "timing", duration: 600 }} className="mb-12">
      <Pressable onPress={open}>
        <View className="flex-row items-center mb-4">
          <View className="w-12 h-[2px] bg-amber-500 mr-4" />
          <Text className="text-[10px] text-amber-600 font-anton font-bold uppercase tracking-[4px]">Signature Showcase</Text>
        </View>

        <View className="mb-4">
          <View className="flex-row items-center gap-4 mb-3">
            <Text numberOfLines={2} className="flex-shrink text-2xl font-anton font-bold text-black uppercase" style={{ letterSpacing: -0.4 }}>{restaurant.name}</Text>
            <View className="px-3 py-1 bg-black rounded-xl flex-row items-center gap-1.5">
              <Star size={16} color="#FBBF24" fill="#FBBF24" />
              <Text className="font-anton text-lg text-white">{restaurant.rating}</Text>
            </View>
          </View>
          <Text className="text-gray-500 text-sm font-medium leading-5 max-w-sm">{restaurant.description}</Text>
        </View>

        {/* Hero dish */}
        <View className="overflow-hidden mb-8 rounded-[40px] bg-gray-100" style={{ aspectRatio: 5 / 6, boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)" }}>
          <ImageWithFallback src={hero.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
          <Scrim to="t" from="rgba(0,0,0,0.4)" end="rgba(0,0,0,0)" style={{ top: undefined, height: "45%" }} />
          <View className="absolute bottom-8 left-4 right-4 p-5 bg-white/90 rounded-[32px] border border-white/20" style={{ boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)" }}>
            <View className="flex-row items-center justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-[10px] font-anton font-bold text-amber-600 uppercase tracking-widest mb-1">Hero Dish</Text>
                <Text numberOfLines={2} className="text-xl font-anton font-bold text-black uppercase" style={{ letterSpacing: -0.3 }}>{hero.name}</Text>
              </View>
              <Text className="text-2xl font-anton font-bold text-black">{formatK(hero.price)}</Text>
            </View>
            <Text numberOfLines={2} className="mt-2 text-gray-500 text-xs font-medium leading-4">{hero.description}</Text>
          </View>
        </View>

        {/* Secondary strip */}
        <View className="flex-row flex-wrap gap-x-3 gap-y-4 pt-6" style={{ borderTopWidth: 3, borderTopColor: "#000" }}>
          {secondary.map((d, idx) => (
            <MotiView
              key={d.id}
              from={{ opacity: 0, translateY: 20 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ delay: idx * 100, type: "timing", duration: 500 }}
              style={{ width: "48%" }}
            >
              <View className="overflow-hidden mb-2 rounded-[32px] border border-gray-100 bg-white" style={{ aspectRatio: 1, boxShadow: "0 8px 16px rgba(0,0,0,0.12)" }}>
                <ImageWithFallback src={d.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
                <View className="absolute bottom-4 right-4 bg-black/80 px-3 py-1.5 rounded-xl">
                  <Text className="font-anton text-sm text-white">{formatK(d.price)}</Text>
                </View>
              </View>
              <Text numberOfLines={1} className="font-anton font-bold text-lg text-black uppercase px-2 mb-1" style={{ letterSpacing: -0.3 }}>{d.name}</Text>
              <Text numberOfLines={2} className="text-gray-500 text-xs font-medium px-2">{d.description}</Text>
            </MotiView>
          ))}
        </View>
        {menuCategories.length === 0 ? null : null}
      </Pressable>
    </MotiView>
  );
}
