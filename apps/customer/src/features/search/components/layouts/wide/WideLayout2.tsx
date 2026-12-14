import React from "react";
import { Text, View } from "react-native";
import { Star } from "@repo/ui";
import { Reveal, TapRipple } from "@repo/app-ui";
import type { MagazineLayoutProps } from "../MagazineLayout1";
import { formatK } from "../MagazineHeader";
import { useOpenRestaurant } from "../useOpenRestaurant";
import { DishGrid, Photo, Title, useFeedSize } from "./parts";

const COLUMNS = 3;

/** Layout 2 on a tablet: the "masterpiece venue" across the page, its dishes in rows of three. */
export default function WideLayout2({ restaurant, dishes }: MagazineLayoutProps) {
  const open = useOpenRestaurant(restaurant.slug);
  const { isBroad, titleSize } = useFeedSize();
  // Not one alone in the last row
  const shown = dishes.length > 1 && dishes.length % COLUMNS === 1 ? dishes.slice(0, -1) : dishes;

  return (
    <Reveal y={30} duration={600} margin={100} className="mb-24">
      <View className="mb-8 flex-row items-end gap-4">
        <Text className="font-anton text-7xl font-bold text-gray-200" style={{ lineHeight: 84 }}>
          {(Number(restaurant.id) % 99) + 1}
        </Text>
        <View className="flex-1 pb-4">
          <View className="mb-1.5 h-px bg-black/5" />
          <Text className="font-anton text-[10px] font-bold uppercase tracking-[6px] text-gray-300">
            Current Selection
          </Text>
        </View>
      </View>

      <View
        className="mb-14 flex-row items-end justify-between gap-8 overflow-hidden rounded-[36px] bg-white p-10"
        style={{ borderWidth: 2.5, borderColor: "#000", boxShadow: "15px 15px 0px 0px rgba(0,0,0,0.02)" }}
      >
        <View className="absolute -right-24 -top-24 h-64 w-64 rounded-full bg-amber-100/30" />
        <View className="flex-1">
          <View className="mb-2 flex-row items-center gap-2.5">
            <View className="h-px w-8 bg-amber-500/60" />
            <Text className="font-anton text-[10px] font-bold uppercase tracking-[2px] text-amber-600/80">
              Masterpiece Venue
            </Text>
          </View>
          <Title size={Math.round(titleSize * 0.78)}>{restaurant.name}</Title>
          <Text numberOfLines={2} className="mt-3 text-lg font-medium italic leading-[28px] text-gray-400">
            &quot;{restaurant.description}&quot;
          </Text>
        </View>
        <View
          className="min-w-[128px] items-center gap-1.5 rounded-[28px] bg-black p-5"
          style={{ transform: [{ rotate: "2deg" }], boxShadow: "0 8px 20px rgba(0,0,0,0.25)" }}
        >
          <Star size={24} color="#FBBF24" fill="#FBBF24" />
          <Text className="font-anton text-3xl font-bold text-white">{restaurant.rating}</Text>
          <Text className="font-anton text-[8px] uppercase tracking-widest text-white/50">Rating Score</Text>
        </View>
      </View>

      <TapRipple onPress={open}>
        <DishGrid dishes={shown} columns={COLUMNS} gap={isBroad ? 40 : 24} rowGap={48}>
          {(dish) => (
            <>
              <Photo src={dish.imageUrl} ratio={3 / 4} />
              <View className="mt-5 flex-row items-start justify-between gap-3 px-2">
                <Text
                  numberOfLines={2}
                  className="flex-1 font-anton text-2xl font-bold uppercase leading-[30px] text-black"
                >
                  {dish.name}
                </Text>
                <Text className="font-anton text-xl leading-[30px] text-amber-700">{formatK(dish.price)}</Text>
              </View>
              <Text numberOfLines={2} className="mt-1.5 px-2 text-sm leading-[21px] text-gray-500">
                {dish.description}
              </Text>
            </>
          )}
        </DishGrid>
      </TapRipple>
    </Reveal>
  );
}
