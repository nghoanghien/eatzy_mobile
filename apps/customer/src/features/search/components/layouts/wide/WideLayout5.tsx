import React from "react";
import { Text, View } from "react-native";
import { Star } from "@repo/ui";
import { Reveal, TapRipple } from "@repo/app-ui";
import type { MagazineLayoutProps } from "../MagazineLayout1";
import { formatK } from "../MagazineHeader";
import { useOpenRestaurant } from "../useOpenRestaurant";
import { DEEP_SHADOW, DishGrid, Kicker, Photo, PriceTag, Title, useFeedSize } from "./parts";

/** Layout 5 on a tablet: the hero plate and the editor's picks, with a column at their right. */
export default function WideLayout5({ restaurant, dishes }: MagazineLayoutProps) {
  const open = useOpenRestaurant(restaurant.slug);
  const { isBroad, titleSize } = useFeedSize();
  const hero = dishes[0];
  if (!hero) return null;
  const picks = dishes.slice(1, 3);
  const aside = dishes.slice(3, 5);
  const series = dishes.slice(5, 9);

  return (
    <Reveal y={30} duration={600} margin={100} className="mb-24">
      <TapRipple onPress={open}>
        <View
          className="mb-12 flex-row items-end justify-between gap-8 overflow-hidden rounded-[36px] border border-white/10 bg-black px-12 py-10"
          style={{ boxShadow: "0 25px 50px -12px rgba(0,0,0,0.4)" }}
        >
          <View className="absolute -right-40 -top-40 h-80 w-80 rounded-full bg-white/5" />
          <View className="flex-1">
            <View className="mb-3 flex-row items-center gap-3">
              <View className="h-px w-10 bg-gray-700" />
              <Kicker color="#6B7280">Featured Selection</Kicker>
            </View>
            <Title size={Math.round(titleSize * 0.78)} color="#FFF">
              {restaurant.name}
            </Title>
            <Text
              numberOfLines={2}
              className="mt-3 max-w-[672px] text-base font-medium italic leading-[26px] text-gray-400"
            >
              {restaurant.description}
            </Text>
          </View>
          <View className="min-w-[120px] items-center gap-2 rounded-[24px] border border-white/10 bg-white/5 p-5">
            <Star size={24} color="#FBBF24" fill="#FBBF24" />
            <Text className="font-anton text-3xl font-bold text-white">{restaurant.rating}</Text>
            <Text className="font-anton text-[8px] uppercase tracking-[1.6px] text-white/30">Verified</Text>
          </View>
        </View>

        <View className={`flex-row items-start ${isBroad ? "gap-14" : "gap-8"}`}>
          <View style={{ flex: aside.length > 0 ? 2 : 1 }}>
            <View className="pb-10">
              <Photo src={hero.imageUrl} ratio={16 / 10} radius={40} shadow={DEEP_SHADOW} />
              <View
                className="absolute bottom-0 left-8 right-8 max-w-[576px] rounded-[32px] border border-white/40 bg-white/95 px-8 py-6"
                style={{ boxShadow: DEEP_SHADOW, transform: [{ rotate: "-1deg" }] }}
              >
                <View className="mb-2 flex-row items-center gap-3">
                  <View className="h-px w-8 bg-amber-500" />
                  <Kicker>Hero Plate</Kicker>
                </View>
                <View className="flex-row items-end gap-6">
                  <View className="flex-1">
                    <Text
                      numberOfLines={1}
                      className="font-anton text-3xl font-bold uppercase leading-[40px] tracking-tight text-black"
                    >
                      {hero.name}
                    </Text>
                    <Text numberOfLines={2} className="mt-1 text-sm font-medium leading-[21px] text-gray-500">
                      {hero.description}
                    </Text>
                  </View>
                  <Text className="font-anton text-3xl font-bold text-black">{formatK(hero.price)}</Text>
                </View>
              </View>
            </View>

            {picks.length > 0 ? (
              <View className="mt-12">
                <DishGrid dishes={picks} columns={2} gap={24}>
                  {(dish, i) => (
                    <>
                      <Photo src={dish.imageUrl} ratio={1} radius={28}>
                        <PriceTag price={dish.price} />
                      </Photo>
                      <View className="mt-5 px-2">
                        <Text className="mb-1 font-anton text-[9px] font-bold uppercase tracking-[3px] text-amber-600">
                          Editor&apos;s Pick {i + 1}
                        </Text>
                        <Text
                          numberOfLines={1}
                          className="mb-1 font-anton text-2xl font-bold uppercase leading-[32px] text-black"
                        >
                          {dish.name}
                        </Text>
                        <Text numberOfLines={2} className="text-sm font-medium leading-[21px] text-gray-500">
                          {dish.description}
                        </Text>
                      </View>
                    </>
                  )}
                </DishGrid>
              </View>
            ) : null}
          </View>

          {aside.length > 0 ? (
            <View className="flex-1 gap-8">
              <View className="rounded-[32px] border border-amber-100/50 bg-amber-50 p-7">
                <Kicker color="#B45309">Masterclass</Kicker>
                <Text className="mt-3 text-sm font-medium leading-[22px] text-gray-500">
                  Handpicked by our curators for their balance of seasonal flavors and presentation.
                </Text>
              </View>
              {aside.map((dish, i) => (
                <Reveal key={dish.id} y={30} delay={i * 100}>
                  <Photo src={dish.imageUrl} ratio={1}>
                    <PriceTag price={dish.price} />
                  </Photo>
                  <Text
                    numberOfLines={2}
                    className="mt-4 px-2 font-anton text-xl font-bold uppercase leading-[26px] tracking-tight text-black"
                  >
                    {dish.name}
                  </Text>
                </Reveal>
              ))}
            </View>
          ) : null}
        </View>

        {series.length > 1 ? (
          <View className="mt-14 pt-12" style={{ borderTopWidth: 4, borderTopColor: "#000" }}>
            <DishGrid dishes={series} columns={series.length} gap={isBroad ? 40 : 20}>
              {(dish, i) => (
                <>
                  <Photo src={dish.imageUrl} ratio={3 / 4} radius={24} />
                  <View className="mt-5 gap-1 px-2">
                    <Text className="font-anton text-[10px] font-bold uppercase tracking-widest text-gray-300">
                      Series {String(i + 3).padStart(2, "0")}
                    </Text>
                    <Text
                      numberOfLines={2}
                      className="font-anton text-xl font-bold uppercase leading-[26px] tracking-tight text-black"
                    >
                      {dish.name}
                    </Text>
                    <Text className="font-anton text-xl font-bold text-amber-600">{formatK(dish.price)}</Text>
                  </View>
                </>
              )}
            </DishGrid>
          </View>
        ) : null}
      </TapRipple>
    </Reveal>
  );
}
