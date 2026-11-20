import React from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { ImageWithFallback, MotiView, useLoading } from "@repo/ui";
import { formatK } from "./MagazineHeader";
import type { MagazineLayoutProps } from "./MagazineLayout1";

const RULE = { borderColor: "#000", borderWidth: 0 } as const;

/** Layout 6 — "Master plate": heavy 3px black frame, big numbered hero row, bordered grid and numbered pairs. */
export default function MagazineLayout6({ restaurant, dishes }: MagazineLayoutProps) {
  const router = useRouter();
  const { show } = useLoading();
  const items = dishes.slice(0, 10);
  const hero = items[0];
  const grid = items.slice(1, 5);
  const pairs = items.slice(5, 7);
  if (!hero) return null;

  const open = () => {
    show("Opening restaurant details");
    setTimeout(() => router.push(`/restaurants/${restaurant.slug}`), 300);
  };

  return (
    <MotiView
      from={{ opacity: 0, translateY: 30 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: "timing", duration: 600 }}
      className="bg-white rounded-[40px] overflow-hidden mb-16"
      style={{ borderWidth: 3, borderColor: "#000", boxShadow: "0 20px 50px rgba(0,0,0,0.05)" }}
    >
      <Pressable onPress={open}>
        {/* Header bar */}
        <View className="bg-black p-4 flex-row items-center justify-between" style={{ borderBottomWidth: 3, borderBottomColor: "#000" }}>
          <Text numberOfLines={1} className="flex-1 pr-3 text-2xl font-anton font-bold uppercase text-white" style={{ letterSpacing: -0.8 }}>{restaurant.name}</Text>
          <View className="bg-amber-500 px-3 py-1 rounded-xl">
            <Text className="font-anton text-xl text-black">{restaurant.rating}</Text>
          </View>
        </View>

        {/* Row 1 — hero */}
        <View className="p-4 gap-6" style={{ ...RULE, borderBottomWidth: 3, borderBottomColor: "#000" }}>
          <View className="overflow-hidden rounded-[32px]" style={{ aspectRatio: 16 / 10, boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)" }}>
            <ImageWithFallback src={hero.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
            <View className="absolute top-4 right-4 bg-white/90 px-4 py-2 rounded-xl border border-white/40">
              <Text className="font-anton text-xl text-black">{formatK(hero.price)}</Text>
            </View>
          </View>
          <View className="flex-row items-start gap-4">
            <Text className="text-5xl font-anton font-bold text-amber-500" style={{ lineHeight: 48 }}>01</Text>
            <View className="flex-1 pt-2">
              <Text className="text-[8px] font-anton font-bold text-gray-400 uppercase tracking-[4px] mb-2">Master Plate Selection</Text>
              <Text numberOfLines={3} className="text-2xl font-anton font-bold text-black uppercase mb-3" style={{ lineHeight: 28, letterSpacing: -0.8 }}>{hero.name}</Text>
              <Text numberOfLines={2} className="text-base text-gray-500 font-medium leading-6 italic">&quot;{hero.description}&quot;</Text>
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
                  borderBottomWidth: idx < 2 && grid.length > 2 ? 3 : 0,
                  borderBottomColor: "#000",
                }}
              >
                <Text className="text-3xl font-anton font-bold text-gray-200 mb-4" style={{ lineHeight: 30 }}>{String(idx + 2).padStart(2, "0")}</Text>
                <View className="mb-4 overflow-hidden rounded-2xl border border-gray-100 bg-white" style={{ aspectRatio: 1, boxShadow: "0 4px 8px rgba(0,0,0,0.1)" }}>
                  <ImageWithFallback src={d.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
                </View>
                <Text numberOfLines={1} className="text-sm font-anton font-bold text-black uppercase mb-1">{d.name}</Text>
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
                    style={{ aspectRatio: 1, width: pairs.length === 1 ? "45%" : "100%", boxShadow: "0 10px 15px -3px rgba(0,0,0,0.12)" }}
                  >
                    <ImageWithFallback src={d.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
                  </View>
                  <View className="flex-1">
                    <Text className="text-3xl font-anton font-bold text-gray-200 mb-2" style={{ lineHeight: 30 }}>{String(idx + 6).padStart(2, "0")}</Text>
                    <Text numberOfLines={1} className="text-base font-anton font-bold text-black uppercase mb-2" style={{ letterSpacing: -0.5 }}>{d.name}</Text>
                    <Text className="text-lg font-anton font-bold text-amber-600">{formatK(d.price)}</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}
      </Pressable>
    </MotiView>
  );
}
