import React from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import type { Dish } from "@repo/types";
import { ImageWithFallback, MotiView, Star, useLoading } from "@repo/ui";
import { formatK } from "./MagazineHeader";
import type { MagazineLayoutProps } from "./MagazineLayout1";

function DishRow({ dish }: { dish: Dish }) {
  return (
    <View className="gap-4">
      <View className="overflow-hidden rounded-[32px] border border-gray-100 bg-white" style={{ aspectRatio: 5 / 3, boxShadow: "0 8px 16px rgba(0,0,0,0.12)" }}>
        <ImageWithFallback src={dish.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
      </View>
      <View className="px-2 pb-4 gap-1">
        <View className="flex-row items-start justify-between mb-1">
          <Text numberOfLines={2} className="flex-1 pr-3 font-anton font-bold text-2xl text-black uppercase" style={{ lineHeight: 26, letterSpacing: -0.3 }}>{dish.name}</Text>
          <Text className="font-anton text-2xl text-amber-600">{formatK(dish.price)}</Text>
        </View>
        <Text numberOfLines={2} className="text-sm text-gray-400 font-medium leading-5">{dish.description}</Text>
      </View>
    </View>
  );
}

function Section({ no, title, dishes }: { no: string; title: string; dishes: Dish[] }) {
  if (dishes.length === 0) return null;
  return (
    <View>
      <View className="mb-8 pl-8" style={{ borderLeftWidth: 6, borderLeftColor: "#000" }}>
        <Text className="text-[10px] font-anton font-bold text-gray-400 uppercase tracking-[3px] mb-2">Section {no}</Text>
        <Text className="text-2xl font-anton font-bold uppercase text-black" style={{ letterSpacing: -0.5 }}>{title}</Text>
      </View>
      <View className="gap-8">
        {dishes.map((d, i) => (
          <MotiView key={d.id} from={{ opacity: 0, translateY: 20 }} animate={{ opacity: 1, translateY: 0 }} transition={{ delay: i * 100, type: "timing", duration: 500 }}>
            <DishRow dish={d} />
          </MotiView>
        ))}
      </View>
    </View>
  );
}

/** Layout 4 — "Contemporary dining selection": fashion-style header and two category sections. */
export default function MagazineLayout4({ restaurant, dishes, menuCategories }: MagazineLayoutProps) {
  const router = useRouter();
  const { show } = useLoading();
  const first = menuCategories[0];
  const second = menuCategories[1];

  let cat1 = dishes.filter((d) => d.menuCategoryId === first?.id).slice(0, 4);
  let cat2 = dishes.filter((d) => d.menuCategoryId === second?.id).slice(0, 4);

  // Keep the two sections balanced (diff <= 2), or split a single category in two
  if (first && second) {
    const diff = cat1.length - cat2.length;
    if (diff > 2) cat1 = cat1.slice(0, cat2.length + 2);
    else if (diff < -2) cat2 = cat2.slice(0, cat1.length + 2);
  } else if (first && dishes.length > 1) {
    const all = dishes.filter((d) => d.menuCategoryId === first.id).slice(0, 8);
    const mid = Math.ceil(all.length / 2);
    cat1 = all.slice(0, mid);
    cat2 = all.slice(mid);
  }

  const open = () => {
    show("Opening restaurant details");
    setTimeout(() => router.push(`/restaurants/${restaurant.slug}`), 300);
  };

  return (
    <MotiView from={{ opacity: 0, translateY: 30 }} animate={{ opacity: 1, translateY: 0 }} transition={{ type: "timing", duration: 600 }} className="mb-12">
      <View className="items-center mb-6">
        <View className="absolute top-0 left-0 right-0 h-1 bg-black" />
        <View className="pt-8 mb-6 items-center">
          <Text className="text-[9px] text-amber-600 font-anton font-bold uppercase tracking-[6px] mb-4 text-center">Contemporary Dining Selection</Text>
          <Text className="text-4xl font-anton font-bold mb-6 uppercase text-black text-center" style={{ lineHeight: 34, letterSpacing: -1 }}>{restaurant.name}</Text>
          <View className="flex-row items-center justify-center gap-4">
            <View className="flex-row items-center gap-2 bg-black px-3 py-1.5 rounded-lg">
              <Star size={16} color="#FBBF24" fill="#FBBF24" />
              <Text className="text-xl font-anton font-bold text-white">{restaurant.rating}</Text>
            </View>
            <View className="h-8 w-px bg-gray-200" />
            <Text numberOfLines={2} className="max-w-[210px] text-xs font-medium text-gray-500 italic opacity-80">{restaurant.address}</Text>
          </View>
        </View>
        <View className="w-full h-px bg-black/5" />
      </View>

      <Text className="mb-12 text-sm text-gray-400 leading-6 font-medium italic text-center">&quot;{restaurant.description}&quot;</Text>

      <Pressable onPress={open} className="gap-12">
        <Section no="01" title={first?.name || "Highlights"} dishes={cat1} />
        <Section no="02" title={second?.name || first?.name || "Selection"} dishes={cat2} />
      </Pressable>
    </MotiView>
  );
}
