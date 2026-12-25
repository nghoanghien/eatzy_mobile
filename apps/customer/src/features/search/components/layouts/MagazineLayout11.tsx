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

const INK = "#2C2416";
const SEPIA = "#8B7355";
const TAN = "#D4A574";

/** Layout 11 — "Curated selection": warm cream panel, sepia type and asymmetric-radius photos. */
export default function MagazineLayout11({ restaurant, dishes }: MagazineLayoutProps) {
  const open = useOpenRestaurant(restaurant.slug);
  const grid = dishes.slice(0, 4);

  return (
    <Reveal
      scale={0.95}
      duration={800} margin={100}
      className="overflow-hidden mb-16 rounded-[32px]"
      style={{ backgroundColor: "#F5E6D3", boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)" }}
    >
      <Scrim to="l" from="rgba(212,165,116,0.1)" end="rgba(212,165,116,0)" style={{ left: undefined, width: "50%" }} />

      <TapRipple onPress={open} className="p-4">
        <View className="items-start gap-4 mb-6 pb-8" style={{ borderBottomWidth: 1, borderBottomColor: "rgba(212,165,116,0.3)" }}>
          <View>
            <Text className="text-[10px] font-anton font-bold uppercase tracking-[5px] mb-2" style={{ color: SEPIA }}>Curated Selection</Text>
            <Text className="text-3xl leading-[30px] font-anton font-bold uppercase tracking-tighter" style={{ color: INK }}>{restaurant.name}</Text>
          </View>
          <View className="flex-row items-center gap-1.5 bg-white/50 px-4 py-1.5 rounded-full border border-white/30">
            <Star size={16} color={TAN} fill={TAN} />
            <Text className="font-anton text-xl font-bold" style={{ color: INK }}>{restaurant.rating}</Text>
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
                className="overflow-hidden mb-4 bg-white/40"
                style={{ aspectRatio: 4 / 3, borderTopRightRadius: 50, borderBottomLeftRadius: 50, borderWidth: 1, borderColor: "rgba(212,165,116,0.2)" }}
              >
                <ImageWithFallback src={d.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
                <View className="absolute bottom-2 right-2 px-3 py-1 rounded-lg" style={{ backgroundColor: INK, transform: [{ rotate: "3deg" }] }}>
                  <Text className="text-white font-anton text-sm">{formatK(d.price)}</Text>
                </View>
              </View>
              <Text numberOfLines={1} className="px-1 py-1 mb-1 text-base leading-5 font-anton font-bold uppercase tracking-tighter" style={{ color: INK }}>{d.name}</Text>
            </Reveal>
          ))}
        </TwoColumns>

        <View className="mt-8 pt-6 flex-row items-center" style={{ borderTopWidth: 1, borderTopColor: "rgba(212,165,116,0.3)" }}>
          <Text className="flex-1 text-sm italic" style={{ color: SEPIA, fontFamily: "serif" }}>{restaurant.address}</Text>
        </View>
      </TapRipple>
    </Reveal>
  );
}
