import React from "react";
import { Text, View } from "react-native";
import { Star } from "@repo/ui";
import { Reveal, TapRipple } from "@repo/app-ui";
import type { MagazineLayoutProps } from "../MagazineLayout1";
import { formatK } from "../MagazineHeader";
import { useOpenRestaurant } from "../useOpenRestaurant";
import { DEEP_SHADOW, Photo, Title, useFeedSize } from "./parts";

/** Layout 1 on a tablet: the featured dish next to the "selection of the day". */
export default function WideLayout1({ restaurant, dishes, distance }: MagazineLayoutProps) {
  const open = useOpenRestaurant(restaurant.slug);
  const { isBroad, titleSize } = useFeedSize();
  const featured = dishes[0];
  if (!featured) return null;

  return (
    <Reveal y={30} duration={600} margin={100} className="mb-24">
      <View className="mb-8 flex-row items-center gap-4">
        <View className="rounded-full bg-black px-3 py-1">
          <Text className="font-anton text-[10px] font-bold tracking-[2px] text-white">
            P.{(Number(restaurant.id) % 50) + 1}
          </Text>
        </View>
        <View className="h-px flex-1 bg-gray-200" />
        <View className="rounded-full border border-gray-100 bg-gray-50 px-4 py-1.5">
          <Text className="font-anton text-[11px] font-bold uppercase tracking-[3.3px] text-gray-400">
            {restaurant.categories?.[0]?.name || "RESTAURANT"}
          </Text>
        </View>
      </View>
      <View className="mb-5 flex-row items-end justify-between gap-8">
        <Title size={titleSize} style={{ flex: 1 }}>
          {restaurant.name}
        </Title>
        <View className="items-end gap-2 pb-2">
          <View className="flex-row items-center gap-2 rounded-2xl border border-amber-100/50 bg-amber-50 px-4 py-2">
            <Star size={20} color="#F59E0B" fill="#F59E0B" />
            <Text className="font-anton text-2xl text-amber-900">{restaurant.rating}</Text>
          </View>
          {distance !== undefined ? (
            <Text className="font-anton text-[10px] font-bold uppercase tracking-widest text-gray-400">
              {distance < 1 ? `${Math.round(distance * 1000)}M` : `${distance.toFixed(1)}KM`} AWAY
            </Text>
          ) : null}
        </View>
      </View>
      {restaurant.description ? (
        <Text className="mb-10 max-w-[720px] text-lg font-medium leading-[29px] text-gray-500">
          {restaurant.description}
        </Text>
      ) : null}

      <TapRipple onPress={open} className={`flex-row ${isBroad ? "gap-12" : "gap-8"}`}>
        <View style={{ flex: isBroad ? 2 : 1.5 }}>
          <Photo src={featured.imageUrl} ratio={16 / 10} radius={40} shadow={DEEP_SHADOW}>
            <View className="absolute bottom-6 right-6 items-end rounded-[24px] border border-white/40 bg-white/90 px-6 py-4">
              <Text className="mb-0.5 font-anton text-[9px] font-bold uppercase tracking-widest text-gray-400">
                Price Start From
              </Text>
              <Text className="font-anton text-3xl font-bold text-black">{formatK(featured.price)}</Text>
            </View>
          </Photo>
          <Text className="mb-2 mt-6 px-2 font-anton text-3xl font-bold uppercase tracking-tight text-black">
            {featured.name}
          </Text>
          <Text numberOfLines={2} className="px-2 text-base leading-[26px] text-gray-500">
            {featured.description}
          </Text>
        </View>

        <View className="flex-1">
          <View className="mb-6 flex-row items-center gap-4">
            <Text className="font-anton text-[10px] font-bold uppercase tracking-[2.5px] text-black">
              Selection of the day
            </Text>
            <View className="h-px flex-1 bg-gray-200" />
          </View>
          <View className="gap-5">
            {dishes.slice(1, 5).map((dish, i) => (
              <Reveal key={dish.id} x={20} delay={i * 100} className="flex-row items-center gap-4">
                <Photo src={dish.imageUrl} radius={20} style={{ width: isBroad ? 104 : 80, aspectRatio: 1 }} />
                <View className="min-w-0 flex-1 gap-1">
                  <Text numberOfLines={2} className="font-anton text-lg font-bold uppercase leading-[24px] text-black">
                    {dish.name}
                  </Text>
                  <View className="flex-row items-center justify-between">
                    <Text className="font-anton text-lg text-amber-600">{formatK(dish.price)}</Text>
                    {dish.rating ? (
                      <View className="flex-row items-center gap-1 rounded-lg bg-gray-100 px-1.5 py-0.5">
                        <Star size={9} color="#F59E0B" fill="#F59E0B" />
                        <Text className="font-anton text-[10px] font-bold text-gray-500">{dish.rating}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              </Reveal>
            ))}
          </View>
          <View className="mt-8 items-center rounded-[20px] bg-black py-5">
            <Text className="font-anton text-sm font-bold uppercase tracking-[2.4px] text-white">Discover Menu</Text>
          </View>
        </View>
      </TapRipple>
    </Reveal>
  );
}
