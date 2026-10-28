import React from "react";
import { Text, View } from "react-native";
import { ImageWithFallback, Star } from "@repo/ui";
import { Scrim } from "@/components/ui/Scrim";
import { Reveal } from "@/components/ui/Reveal";
import { TapRipple } from "@/components/ui/TapRipple";
import { TwoColumns } from "@/components/ui/TwoColumns";
import { useOpenRestaurant } from "./useOpenRestaurant";
import { formatK } from "./MagazineHeader";
import type { MagazineLayoutProps } from "./MagazineLayout1";

/** Layout 8 — "Masterclass": dark panel with amber glow and photos with asymmetric corner radii. */
export default function MagazineLayout8({ restaurant, dishes }: MagazineLayoutProps) {
  const open = useOpenRestaurant(restaurant.slug);
  const grid = dishes.slice(0, 4);

  return (
    <Reveal
      scale={0.95}
      duration={800} margin={100}
      className="overflow-hidden mb-16 rounded-[32px] bg-black"
      style={{ boxShadow: "0 25px 50px -12px rgba(0,0,0,0.4)" }}
    >
      {/* Amber glow on the right half */}
      <Scrim to="l" from="rgba(245,158,11,0.1)" end="rgba(245,158,11,0)" style={{ left: undefined, width: "50%" }} />

      <TapRipple onPress={open} className="p-4">
        <View className="items-start gap-4 mb-6 pb-8" style={{ borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.1)" }}>
          <View>
            <Text className="text-[10px] font-anton font-bold text-amber-500 uppercase tracking-[5px] mb-4">Masterclass Selection</Text>
            <Text className="text-3xl leading-[30px] font-anton font-bold uppercase tracking-tighter text-white">{restaurant.name}</Text>
          </View>
          <View className="flex-row items-center gap-1.5 bg-white/10 px-4 py-1.5 rounded-full border border-white/10">
            <Star size={16} color="#FBBF24" fill="#FBBF24" />
            <Text className="font-anton text-xl font-bold text-white">{restaurant.rating}</Text>
          </View>
        </View>

        <TwoColumns gap={12}>
          {grid.map((d, i) => (
            <Reveal
              key={d.id}
              x={i % 2 === 0 ? -40 : 40}
              delay={i * 100} duration={600}
            >
              <View
                className="overflow-hidden mb-4 bg-zinc-900"
                style={{ aspectRatio: 4 / 3, borderTopRightRadius: 50, borderBottomLeftRadius: 50, borderWidth: 1, borderColor: "rgba(255,255,255,0.05)" }}
              >
                <ImageWithFallback src={d.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
                <View className="absolute bottom-2 right-2 bg-white px-3 py-1 rounded-lg" style={{ transform: [{ rotate: "3deg" }] }}>
                  <Text className="text-black font-anton text-sm">{formatK(d.price)}</Text>
                </View>
              </View>
              <View className="px-1">
                <Text className="text-[8px] font-anton font-bold text-amber-500 uppercase tracking-widest mb-1">Plate 0{i + 1}</Text>
                <Text numberOfLines={1} className="text-base leading-5 py-1 mb-1 font-anton font-bold uppercase tracking-tighter text-white">{d.name}</Text>
              </View>
            </Reveal>
          ))}
        </TwoColumns>

        <View className="mt-6 pt-6 flex-row items-center" style={{ borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.05)" }}>
          <Text className="text-gray-500 text-sm italic flex-1" style={{ fontFamily: "serif" }}>{restaurant.address}</Text>
        </View>
      </TapRipple>
    </Reveal>
  );
}
