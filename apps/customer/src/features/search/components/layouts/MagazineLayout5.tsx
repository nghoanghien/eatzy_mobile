import React from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import type { Dish } from "@repo/types";
import { ImageWithFallback, MotiView, Star, useLoading } from "@repo/ui";
import { formatK } from "./MagazineHeader";
import type { MagazineLayoutProps } from "./MagazineLayout1";

const SHADOW = "0 8px 16px rgba(0,0,0,0.12)";

function PriceChip({ price, solid }: { price: number; solid?: boolean }) {
  return (
    <View
      className={`absolute top-4 right-4 px-3 py-1 ${solid ? "bg-black rounded-full border border-white/20" : "bg-black/80 rounded-xl border border-white/10 py-1.5"}`}
    >
      <Text className="font-anton text-sm text-white">{formatK(price)}</Text>
    </View>
  );
}

/** Layout 5 — "Featured selection": black masthead, editor's picks, sidebar pair and a numbered series strip. */
export default function MagazineLayout5({ restaurant, dishes }: MagazineLayoutProps) {
  const router = useRouter();
  const { show } = useLoading();
  const spotlight = dishes.slice(1, 3);
  const sidebar = dishes.slice(3, 5);
  const bottom = dishes.slice(5, 9);

  const open = () => {
    show("Opening restaurant details");
    setTimeout(() => router.push(`/restaurants/${restaurant.slug}`), 300);
  };

  return (
    <MotiView from={{ opacity: 0, translateY: 30 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: "timing", duration: 600 }} className="mb-16">
      <Pressable onPress={open}>
        {/* Masthead */}
        <View className="bg-black px-8 py-8 mb-12 rounded-[36px] overflow-hidden border border-white/10" style={{ boxShadow: "0 25px 50px -12px rgba(0,0,0,0.4)" }}>
          <View className="absolute -top-40 -right-40 w-80 h-80 bg-white/5 rounded-full" />
          <View className="flex-row items-center gap-3 mb-4">
            <View className="w-10 h-px bg-gray-800" />
            <Text className="text-[9px] uppercase font-anton font-bold tracking-[5px] text-gray-500">Featured Selection</Text>
          </View>
          <Text className="text-4xl font-anton font-bold uppercase text-white mb-4" style={{ lineHeight: 34, letterSpacing: -1 }}>{restaurant.name}</Text>
          <Text numberOfLines={2} className="text-gray-400 text-sm font-medium leading-5 opacity-80 italic mb-6">{restaurant.description}</Text>
          <View className="self-start items-center gap-2 bg-white/5 p-4 rounded-[24px] border border-white/10 min-w-[100px]">
            <Star size={20} color="#FBBF24" fill="#FBBF24" />
            <Text className="text-2xl font-anton font-bold text-white">{restaurant.rating}</Text>
            <Text className="text-[8px] uppercase font-anton tracking-[3px] text-white/30">Verified</Text>
          </View>
        </View>

        {/* Editor's picks */}
        <View className="gap-4">
          {spotlight.map((d: Dish) => (
            <View key={d.id} className="p-2">
              <View className="overflow-hidden rounded-[28px] mb-6" style={{ aspectRatio: 1, boxShadow: "0 20px 25px -5px rgba(0,0,0,0.15)" }}>
                <ImageWithFallback src={d.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
                <PriceChip price={d.price} solid />
              </View>
              <View className="px-2">
                <Text numberOfLines={1} className="text-2xl font-anton font-bold text-black uppercase mb-3">{d.name}</Text>
                <Text numberOfLines={2} className="text-xs text-gray-500 font-medium leading-4">{d.description}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Sidebar pair */}
        {sidebar.length > 0 && (
          <View className="flex-row gap-4 mt-10">
            {sidebar.map((d: Dish) => (
              <View key={d.id} className="flex-1">
                <View className="overflow-hidden mb-4 rounded-[32px] border border-gray-100 bg-white" style={{ aspectRatio: 1, boxShadow: SHADOW }}>
                  <ImageWithFallback src={d.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
                  <PriceChip price={d.price} />
                </View>
                <Text numberOfLines={1} className="font-anton font-bold text-lg text-black uppercase px-2">{d.name}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Series strip */}
        {bottom.length > 1 && (
          <View className="flex-row flex-wrap gap-x-3 gap-y-4 mt-6 pt-6" style={{ borderTopWidth: 4, borderTopColor: "#000" }}>
            {bottom.map((d: Dish) => (
              <View key={d.id} style={{ width: "48%" }}>
                <View className="overflow-hidden mb-3 rounded-[24px] border border-gray-100 bg-white" style={{ aspectRatio: 3 / 4, boxShadow: SHADOW }}>
                  <ImageWithFallback src={d.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
                </View>
                <View className="px-2 gap-1">
                  <Text numberOfLines={2} className="font-anton font-bold text-lg text-black uppercase" style={{ lineHeight: 20 }}>{d.name}</Text>
                  <Text className="text-xl font-anton font-bold text-amber-600">{formatK(d.price)}</Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </Pressable>
    </MotiView>
  );
}
