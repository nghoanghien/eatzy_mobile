import React from "react";
import { Text, View } from "react-native";
import type { Dish, MenuCategory } from "@repo/types";
import { ImageWithFallback, Star } from "@repo/ui";
import { Reveal, TapRipple } from "@repo/app-ui";
import { useOpenRestaurant } from "./useOpenRestaurant";
import { formatK } from "./MagazineHeader";
import type { MagazineLayoutProps } from "./MagazineLayout1";

function DishRow({ dish }: { dish: Dish }) {
  return (
    <View className="gap-6">
      <View className="overflow-hidden rounded-[32px] border border-gray-100 bg-white" style={{ aspectRatio: 5 / 3, boxShadow: "0 8px 16px rgba(0,0,0,0.12)" }}>
        <ImageWithFallback src={dish.imageUrl} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
      </View>
      <View className="px-2 pb-4 gap-1">
        <View className="flex-row items-start justify-between mb-1">
          <Text className="flex-1 pr-3 font-anton font-bold text-2xl leading-6 text-black uppercase tracking-tight">{dish.name}</Text>
          <Text className="font-anton text-2xl leading-6 text-amber-600">{formatK(dish.price)}</Text>
        </View>
        <Text numberOfLines={2} className="text-sm text-gray-400 font-medium leading-[23px]">{dish.description}</Text>
      </View>
    </View>
  );
}

function Section({ no, title, dishes, x }: { no: string; title: string; dishes: Dish[]; x: number }) {
  if (dishes.length === 0) return null;
  return (
    <View>
      <View className="mb-12 pl-8" style={{ borderLeftWidth: 6, borderLeftColor: "#000" }}>
        <Text className="text-[10px] font-anton font-bold text-gray-400 uppercase tracking-[3px] mb-2">Section {no}</Text>
        <Text className="text-2xl font-anton font-bold uppercase tracking-tighter text-black">{title}</Text>
      </View>
      <View className="gap-8">
        {dishes.map((d, i) => (
          <Reveal key={d.id} x={x} delay={i * 100}>
            <DishRow dish={d} />
          </Reveal>
        ))}
      </View>
    </View>
  );
}

/** The dishes of its two sections. */
export function splitInSections(dishes: Dish[], [first, second]: MenuCategory[]) {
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
  return { first: cat1, second: cat2 };
}

/** Layout 4 — "Contemporary dining selection": fashion-style header and two category sections. */
export default function MagazineLayout4({ restaurant, dishes, menuCategories }: MagazineLayoutProps) {
  const open = useOpenRestaurant(restaurant.slug);
  const first = menuCategories[0];
  const second = menuCategories[1];

  const { first: cat1, second: cat2 } = splitInSections(dishes, menuCategories);

  return (
    <Reveal y={30} duration={600} margin={100} className="mb-12">
      <View className="items-center mb-6">
        <View className="absolute top-0 left-0 right-0 h-1 bg-black" />
        <View className="pt-8 mb-6 items-center">
          <Text className="text-[9px] text-amber-600 font-anton font-bold uppercase tracking-[5.4px] mb-4 text-center">Contemporary Dining Selection</Text>
          <Text className="text-4xl font-anton font-bold mb-6 uppercase tracking-tighter text-black text-center" style={{ lineHeight: 30.6 }}>{restaurant.name}</Text>
          <View className="flex-row items-center justify-center gap-4">
            <View className="flex-row items-center gap-2 bg-black px-3 py-1.5 rounded-lg">
              <Star size={16} color="#FBBF24" fill="#FBBF24" />
              <Text className="text-xl font-anton font-bold text-white">{restaurant.rating}</Text>
            </View>
            <View className="h-8 w-px bg-gray-200" />
            <Text className="shrink max-w-[250px] text-xs leading-[15px] font-medium text-gray-500 italic opacity-80">{restaurant.address}</Text>
          </View>
        </View>
        <View className="w-full h-px bg-black/5" />
      </View>

      <Text className="mb-12 text-sm text-gray-400 leading-[23px] font-medium italic text-center">&quot;{restaurant.description}&quot;</Text>

      <TapRipple onPress={open} className="gap-12">
        <Section x={-30} no="01" title={first?.name || "Highlights"} dishes={cat1} />
        <Section x={30} no="02" title={second?.name || first?.name || "Selection"} dishes={cat2} />
      </TapRipple>
    </Reveal>
  );
}
