import React from "react";
import { Text, View } from "react-native";
import { ImageWithFallback } from "@repo/ui";
import { Reveal } from "@/components/ui/Reveal";
import { TapRipple } from "@/components/ui/TapRipple";
import { useOpenRestaurant } from "./useOpenRestaurant";
import { formatK } from "./MagazineHeader";
import type { MagazineLayoutProps } from "./MagazineLayout1";

const RULE = { borderColor: "#000", borderWidth: 0 } as const;

/** Layout 6 — "Master plate": heavy 3px black frame, big numbered hero row, bordered grid and numbered pairs. */
export default function MagazineLayout6({ restaurant, dishes }: MagazineLayoutProps) {
  const open = useOpenRestaurant(restaurant.slug);
  const items = dishes.slice(0, 10);
  const hero = items[0];
  const grid = items.slice(1, 5);
  const pairs = items.slice(5, 7);
  if (!hero) return null;

  return (
    <Reveal
      y={30}
      duration={700} margin={100}
      className="bg-white rounded-[40px] overflow-hidden mb-16"
      style={{ borderWidth: 3, borderColor: "#000", boxShadow: "0 20px 50px rgba(0,0,0,0.05)" }}
    >
      <TapRipple onPress={open}>
        {/* Header bar */}
        <View className="bg-black p-4 flex-row items-center justify-between" style={{ borderBottomWidth: 3, borderBottomColor: "#000" }}>
          <Text className="flex-1 pr-3 text-2xl font-anton font-bold uppercase tracking-tighter text-white">{restaurant.name}</Text>
          <View className="bg-amber-500 px-3 py-1 rounded-xl">
            <Text className="font-anton text-xl text-black">{restaurant.rating}</Text>
          </View>
        </View>

        {/* Row 1 — hero */}
        <View className="p-4 gap-8" style={{ ...RULE, borderBottomWidth: 3, borderBottomColor: "#000" }}>
          <View className="overflow-hidden rounded-[32px]" style={{ aspectRatio: 16 / 10, boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)" }}>
            <ImageWithFallback src={hero.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
            <View className="absolute top-4 right-4 bg-white/90 px-4 py-2 rounded-xl border border-white/40">
              <Text className="font-anton text-xl text-black">{formatK(hero.price)}</Text>
            </View>
          </View>
          <View className="flex-row items-start gap-4">
            <Text className="text-5xl font-anton font-bold text-amber-500" style={{ lineHeight: 48 }}>01</Text>
            <View className="flex-1 pt-2">
              <Text className="text-[8px] font-anton font-bold text-gray-400 uppercase tracking-[3.2px] mb-2">Master Plate Selection</Text>
              <Text className="text-2xl leading-[30px] font-anton font-bold text-black uppercase tracking-tighter mb-3">{hero.name}</Text>
              <Text numberOfLines={2} className="text-base text-gray-500 font-medium leading-[26px] italic">&quot;{hero.description}&quot;</Text>
              <View className="mt-6 self-start px-6 py-2 bg-black rounded-xl">
                <Text className="text-white font-anton text-lg uppercase tracking-widest">Explore Now</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Row 2 — 2x2 grid */}
        {grid.length > 0 && (
          <View className="flex-row flex-wrap" style={{ borderBottomWidth: 3, borderBottomColor: "#000" }}>
            {grid.map((d, idx) => (
              <View
                key={d.id}
                className="p-4"
                style={{
                  width: "50%",
                  borderRightWidth: idx % 2 === 0 ? 3 : 0,
                  borderRightColor: "#000",
                }}
              >
                <Text className="text-3xl font-anton font-bold text-gray-200 mb-4" style={{ lineHeight: 30 }}>{String(idx + 2).padStart(2, "0")}</Text>
                <View className="w-full mb-4 overflow-hidden rounded-2xl border border-gray-100 bg-white" style={{ aspectRatio: 1, boxShadow: "0 4px 8px rgba(0,0,0,0.1)" }}>
                  <ImageWithFallback src={d.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
                </View>
                <Text numberOfLines={1} className="text-sm leading-[17.5px] font-anton font-bold text-black uppercase tracking-tight mb-1">{d.name}</Text>
                <Text className="text-lg font-anton font-bold text-amber-600">{formatK(d.price)}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Row 3 — large pairs */}
        {pairs.length > 0 && (
          <View className="flex-row">
            {pairs.map((d, idx) => (
              <View key={d.id} className="p-4" style={{ flex: 1, borderRightWidth: idx === 0 && pairs.length > 1 ? 3 : 0, borderRightColor: "#000" }}>
                <View className={pairs.length === 1 ? "flex-row gap-4 items-center" : "gap-4"}>
                  <View
                    className="overflow-hidden rounded-2xl border border-gray-100 bg-white"
                    style={{ aspectRatio: 1, width: pairs.length === 1 ? 128 : "100%", boxShadow: "0 10px 15px -3px rgba(0,0,0,0.12)" }}
                  >
                    <ImageWithFallback src={d.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
                  </View>
                  <View className={pairs.length === 1 ? "flex-1" : ""}>
                    <Text className="text-3xl font-anton font-bold text-gray-200 mb-2" style={{ lineHeight: 30 }}>{String(idx + 6).padStart(2, "0")}</Text>
                    <Text numberOfLines={1} className="text-base font-anton font-bold text-black uppercase tracking-tighter leading-4 mb-2">{d.name}</Text>
                    <Text className="text-lg font-anton font-bold text-amber-600">{formatK(d.price)}</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}
      </TapRipple>
    </Reveal>
  );
}
