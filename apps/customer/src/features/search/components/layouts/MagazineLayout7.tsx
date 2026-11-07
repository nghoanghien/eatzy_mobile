import React from "react";
import { Text, View } from "react-native";
import { ImageWithFallback, Star } from "@repo/ui";
import { Reveal } from "@/components/ui/Reveal";
import { TapRipple } from "@/components/ui/TapRipple";
import { TwoColumns } from "@/components/ui/TwoColumns";
import { useOpenRestaurant } from "./useOpenRestaurant";
import { formatK } from "./MagazineHeader";
import type { MagazineLayoutProps } from "./MagazineLayout1";

/** Layout 7 — "Contemporary series": off-white panel, heavy header rule and three tall "plates". */
export default function MagazineLayout7({ restaurant, dishes }: MagazineLayoutProps) {
  const open = useOpenRestaurant(restaurant.slug);
  const cols = dishes.slice(0, 3);

  return (
    <Reveal
      y={30}
      duration={800} margin={100}
      className="bg-[#fafafa] overflow-hidden mb-16 rounded-[40px] border border-gray-100"
      style={{ boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)" }}
    >
      <TapRipple onPress={open} className="p-5">
        <View className="items-center gap-6 mb-16 pb-10" style={{ borderBottomWidth: 3, borderBottomColor: "#000" }}>
          <View>
            <Text className="text-[10px] font-anton font-bold text-amber-600 uppercase tracking-[5px] mb-3">Contemporary Series</Text>
            <Text className="text-3xl font-anton font-bold text-black uppercase tracking-tighter" style={{ lineHeight: 25.5 }}>{restaurant.name}</Text>
          </View>
          <View className="items-end">
            <View className="flex-row items-center gap-2 bg-black px-6 py-2 rounded-2xl">
              <Star size={20} color="#FBBF24" fill="#FBBF24" />
              <Text className="font-anton text-2xl font-bold text-white">{restaurant.rating}</Text>
            </View>
            <Text className="mt-4 text-sm text-gray-400 max-w-[200px] text-right italic" style={{ fontFamily: "serif" }}>&quot;{restaurant.description}&quot;</Text>
          </View>
        </View>

        <TwoColumns gap={16}>
          {cols.map((d, i) => (
            <Reveal
              key={d.id}
              y={40}
              delay={i * 150} duration={600}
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
                <Text numberOfLines={1} className="text-base font-anton font-bold text-black uppercase tracking-tight leading-4 mb-1.5">{d.name}</Text>
              </View>
            </Reveal>
          ))}
        </TwoColumns>
      </TapRipple>
    </Reveal>
  );
}
