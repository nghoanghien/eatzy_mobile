import React from "react";
import { Text, View } from "react-native";
import type { Dish } from "@repo/types";
import { ImageWithFallback, Star } from "@repo/ui";
import { Reveal } from "@/components/ui/Reveal";
import { TapRipple } from "@/components/ui/TapRipple";
import { TwoColumns } from "@/components/ui/TwoColumns";
import { useOpenRestaurant } from "./useOpenRestaurant";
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
  const open = useOpenRestaurant(restaurant.slug);
  const spotlight = dishes.slice(1, 3);
  const sidebar = dishes.slice(3, 5);
  const bottom = dishes.slice(5, 9);

  return (
    <Reveal y={30} duration={600} margin={100} className="mb-16">
      <TapRipple onPress={open}>
        {/* Masthead */}
        <View className="bg-black px-8 py-8 mb-12 rounded-[36px] overflow-hidden border border-white/10" style={{ boxShadow: "0 25px 50px -12px rgba(0,0,0,0.4)" }}>
          <View className="absolute -top-40 -right-40 w-80 h-80 bg-white/5 rounded-full" />
          <View className="flex-row items-center gap-3 mb-4">
            <View className="w-10 h-px bg-gray-800" />
            <Text className="text-[9px] uppercase font-anton font-bold tracking-[3.6px] text-gray-500">Featured Selection</Text>
          </View>
          <Text className="text-4xl font-anton font-bold uppercase tracking-tighter text-white mb-4" style={{ lineHeight: 30.6 }}>{restaurant.name}</Text>
          <Text numberOfLines={2} className="text-gray-400 text-sm font-medium leading-[23px] opacity-80 italic mb-8">{restaurant.description}</Text>
          <View className="items-center gap-2 bg-white/5 p-4 rounded-[24px] border border-white/10">
            <Star size={20} color="#FBBF24" fill="#FBBF24" />
            <Text className="text-2xl leading-6 font-anton font-bold text-white">{restaurant.rating}</Text>
            <Text className="text-[8px] uppercase font-anton tracking-[1.6px] text-white/30">Verified</Text>
          </View>
        </View>

        {/* Editor's picks */}
        <View className="gap-4">
          {spotlight.map((d: Dish) => (
            <View key={d.id} className="p-2">
              <View className="w-full overflow-hidden rounded-[28px] mb-6" style={{ aspectRatio: 1, boxShadow: "0 20px 25px -5px rgba(0,0,0,0.15)" }}>
                <ImageWithFallback src={d.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
                <PriceChip price={d.price} solid />
              </View>
              <View className="px-2">
                <Text numberOfLines={1} className="text-2xl font-anton font-bold text-black uppercase mb-3">{d.name}</Text>
                <Text numberOfLines={2} className="text-xs text-gray-500 font-medium leading-[19.5px]">{d.description}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Sidebar pair */}
        {sidebar.length > 0 && (
          <View className="mt-10">
            <TwoColumns gap={16}>
            {sidebar.map((d: Dish, i) => (
              <Reveal key={d.id} y={30} delay={i * 100}>
                <View className="w-full overflow-hidden mb-4 rounded-[32px] border border-gray-100 bg-white" style={{ aspectRatio: 1, boxShadow: SHADOW }}>
                  <ImageWithFallback src={d.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
                  <PriceChip price={d.price} />
                </View>
                <Text numberOfLines={1} className="font-anton font-bold text-lg text-black uppercase tracking-tight px-2">{d.name}</Text>
              </Reveal>
            ))}
            </TwoColumns>
          </View>
        )}

        {/* Series strip */}
        {bottom.length > 1 && (
          <View className="mt-6 pt-6" style={{ borderTopWidth: 4, borderTopColor: "#000" }}>
            <TwoColumns gap={12} rowGap={16}>
            {bottom.map((d: Dish, i) => (
              <Reveal key={d.id} y={30} delay={i * 80}>
                <View className="w-full overflow-hidden mb-3 rounded-[24px] border border-gray-100 bg-white" style={{ aspectRatio: 3 / 4, boxShadow: SHADOW }}>
                  <ImageWithFallback src={d.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
                </View>
                <View className="px-2 gap-1">
                  <Text numberOfLines={2} className="font-anton font-bold text-lg leading-[18px] text-black uppercase tracking-tight">{d.name}</Text>
                  <Text className="text-xl font-anton font-bold text-amber-600">{formatK(d.price)}</Text>
                </View>
              </Reveal>
            ))}
            </TwoColumns>
          </View>
        )}
      </TapRipple>
    </Reveal>
  );
}
