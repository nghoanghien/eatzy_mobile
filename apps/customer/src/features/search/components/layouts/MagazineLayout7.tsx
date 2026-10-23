import React from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ImageWithFallback, MotiView, Star, useLoading } from "@repo/ui";
import { formatK } from "./MagazineHeader";
import type { MagazineLayoutProps } from "./MagazineLayout1";

/** Layout 7 — "Contemporary series": off-white panel, heavy header rule and three tall "plates". */
export default function MagazineLayout7({ restaurant, dishes }: MagazineLayoutProps) {
  const router = useRouter();
  const { show } = useLoading();
  const cols = dishes.slice(0, 3);

  const open = () => {
    show("Opening restaurant details");
    setTimeout(() => router.push(`/restaurants/${restaurant.slug}`), 300);
  };

  return (
    <MotiView
      from={{ opacity: 0, translateY: 30 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: "timing", duration: 600 }}
      className="bg-[#fafafa] overflow-hidden mb-16 rounded-[40px] border border-gray-100"
      style={{ boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)" }}
    >
      <Pressable onPress={open} className="p-5">
        <View className="items-center gap-6 mb-10 pb-8" style={{ borderBottomWidth: 3, borderBottomColor: "#000" }}>
          <View className="self-start">
            <Text className="text-[10px] font-anton font-bold text-amber-600 uppercase tracking-[5px] mb-3">Contemporary Series</Text>
            <Text className="text-3xl font-anton font-bold text-black uppercase" style={{ lineHeight: 28, letterSpacing: -1 }}>{restaurant.name}</Text>
          </View>
          <View className="items-end self-stretch">
            <View className="flex-row items-center gap-2 bg-black px-6 py-2 rounded-2xl">
              <Star size={20} color="#FBBF24" fill="#FBBF24" />
              <Text className="font-anton text-2xl font-bold text-white">{restaurant.rating}</Text>
            </View>
            <Text numberOfLines={3} className="mt-4 text-sm font-medium text-gray-400 max-w-[200px] text-right italic">&quot;{restaurant.description}&quot;</Text>
          </View>
        </View>

        <View className="flex-row flex-wrap gap-4">
          {cols.map((d, i) => (
            <MotiView
              key={d.id}
              from={{ opacity: 0, translateY: 30 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ delay: i * 120, type: "timing", duration: 600 }}
              style={{ width: "47.5%" }}
              className="items-center"
            >
              <View className="w-full mb-4">
                <View className="overflow-hidden rounded-[24px] bg-gray-100" style={{ aspectRatio: 3 / 4, boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)" }}>
                  <ImageWithFallback src={d.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
                  <View className="absolute top-3 right-3 bg-white/90 px-3 py-1 rounded-xl" style={{ boxShadow: "0 4px 10px rgba(0,0,0,0.15)" }}>
                    <Text className="font-anton text-base text-black">{formatK(d.price)}</Text>
                  </View>
                </View>
              </View>
              <View className="w-full px-2 items-center">
                <Text className="text-[8px] font-anton font-bold text-gray-300 uppercase tracking-widest mb-1">Plate {String(i + 1).padStart(2, "0")}</Text>
                <Text numberOfLines={1} className="text-base font-anton font-bold text-black uppercase" style={{ letterSpacing: -0.3 }}>{d.name}</Text>
              </View>
            </MotiView>
          ))}
        </View>
      </Pressable>
    </MotiView>
  );
}
