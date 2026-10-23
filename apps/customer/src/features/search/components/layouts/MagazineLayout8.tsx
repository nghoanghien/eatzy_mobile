import React from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ImageWithFallback, MotiView, Star, useLoading } from "@repo/ui";
import { Scrim } from "@/components/ui/Scrim";
import { formatK } from "./MagazineHeader";
import type { MagazineLayoutProps } from "./MagazineLayout1";

/** Layout 8 — "Masterclass": dark panel with amber glow and photos with asymmetric corner radii. */
export default function MagazineLayout8({ restaurant, dishes }: MagazineLayoutProps) {
  const router = useRouter();
  const { show } = useLoading();
  const grid = dishes.slice(0, 4);

  const open = () => {
    show("Opening restaurant details");
    setTimeout(() => router.push(`/restaurants/${restaurant.slug}`), 300);
  };

  return (
    <MotiView
      from={{ opacity: 0, translateY: 30 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: "timing", duration: 600 }}
      className="overflow-hidden mb-16 rounded-[32px] bg-black"
      style={{ boxShadow: "0 25px 50px -12px rgba(0,0,0,0.4)" }}
    >
      {/* Amber glow on the right half */}
      <Scrim to="l" from="rgba(245,158,11,0.1)" end="rgba(245,158,11,0)" style={{ left: undefined, width: "50%" }} />

      <Pressable onPress={open} className="p-4">
        <View className="flex-row items-end justify-between gap-4 mb-6 pb-8" style={{ borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.1)" }}>
          <View className="flex-1">
            <Text className="text-[10px] font-anton font-bold text-amber-500 uppercase tracking-[5px] mb-4">Masterclass Selection</Text>
            <Text numberOfLines={3} className="text-3xl font-anton font-bold uppercase text-white" style={{ lineHeight: 32, letterSpacing: -1 }}>{restaurant.name}</Text>
          </View>
          <View className="flex-row items-center gap-1.5 bg-white/10 px-4 py-1.5 rounded-full border border-white/10">
            <Star size={16} color="#FBBF24" fill="#FBBF24" />
            <Text className="font-anton text-xl font-bold text-white">{restaurant.rating}</Text>
          </View>
        </View>

        <View className="flex-row flex-wrap gap-3">
          {grid.map((d, i) => (
            <MotiView
              key={d.id}
              from={{ opacity: 0, translateY: 30 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ delay: i * 120, type: "timing", duration: 600 }}
              style={{ width: "48.5%" }}
            >
              <View
                className="overflow-hidden mb-4 bg-zinc-900"
                style={{ aspectRatio: 4 / 3, borderTopRightRadius: 50, borderBottomLeftRadius: 50, borderTopLeftRadius: 8, borderBottomRightRadius: 8 }}
              >
                <ImageWithFallback src={d.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
                <View className="absolute bottom-2 right-2 bg-white px-3 py-1 rounded-xl">
                  <Text className="text-black font-anton text-sm">{formatK(d.price)}</Text>
                </View>
              </View>
              <View className="px-1">
                <Text className="text-[8px] font-anton font-bold text-amber-500 uppercase tracking-widest mb-1">Plate 0{i + 1}</Text>
                <Text numberOfLines={2} className="text-base font-anton font-bold uppercase text-white" style={{ lineHeight: 18, letterSpacing: -0.4 }}>{d.name}</Text>
              </View>
            </MotiView>
          ))}
        </View>

        <View className="mt-6 pt-6 flex-row items-center justify-end" style={{ borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.05)" }}>
          <Text numberOfLines={2} className="text-gray-500 text-sm italic text-right flex-1">{restaurant.address}</Text>
        </View>
      </Pressable>
    </MotiView>
  );
}
