import React from "react";
import { Text, View } from "react-native";
import { Reveal, TapRipple } from "@repo/app-ui";
import type { MagazineLayoutProps } from "../MagazineLayout1";
import { formatK } from "../MagazineHeader";
import { useOpenRestaurant } from "../useOpenRestaurant";
import { DEEP_SHADOW, DishGrid, Kicker, Photo, PriceTag, Rating, Title, useFeedSize } from "./parts";

/** Layout 3 on a tablet: "look at this plate" beside the plate, three more under a heavy rule. */
export default function WideLayout3({ restaurant, dishes, menuCategories }: MagazineLayoutProps) {
  const open = useOpenRestaurant(restaurant.slug);
  const { isBroad, titleSize } = useFeedSize();
  const hero = dishes[0];
  if (!hero) return null;
  const others = dishes.slice(1, 4);

  return (
    <Reveal y={30} duration={600} margin={100} className="mb-24">
      <TapRipple onPress={open}>
        <View className={`flex-row ${isBroad ? "gap-16" : "gap-10"}`}>
          <View className="flex-1 justify-center">
            <View className="mb-8 flex-row items-center gap-4">
              <View className="h-[2px] w-12 bg-amber-500" />
              <Kicker>Signature Showcase</Kicker>
            </View>
            <Title size={titleSize}>
              Look{"\n"}at this{"\n"}
              <Text style={{ color: "#F59E0B" }}>plate.</Text>
            </Title>
            <View className="mb-3 mt-8 flex-row items-center gap-4">
              <Text
                numberOfLines={2}
                className="shrink font-anton text-3xl font-bold uppercase leading-[38px] tracking-tight text-black"
              >
                {restaurant.name}
              </Text>
              <Rating value={restaurant.rating} />
            </View>
            <Text className="mb-8 text-lg font-medium leading-[28px] text-gray-500">{restaurant.description}</Text>
            <View className="overflow-hidden rounded-[28px] border border-gray-100 bg-white p-7">
              <View className="absolute bottom-0 left-0 top-0 w-2 bg-black" />
              <Text className="text-base font-medium italic leading-[25px] text-gray-800">
                &quot;{menuCategories[0]?.name || "Signature dishes"} that define culinary excellence in every single
                bite.&quot;
              </Text>
            </View>
          </View>
          <View style={{ flex: isBroad ? 1.4 : 1.25 }}>
            <Photo src={hero.imageUrl} ratio={isBroad ? 5 / 6 : 3 / 4} radius={40} shadow={DEEP_SHADOW}>
              <View
                className="absolute bottom-6 left-6 right-6 rounded-[32px] border border-white/20 bg-white/90 p-7"
                style={{ boxShadow: DEEP_SHADOW }}
              >
                <View className="flex-row items-center justify-between gap-4">
                  <View className="flex-1">
                    <Text className="mb-1 font-anton text-[10px] font-bold uppercase tracking-widest text-amber-600">
                      Hero Dish
                    </Text>
                    <Text
                      numberOfLines={2}
                      className="font-anton text-3xl font-bold uppercase leading-[38px] tracking-tight text-black"
                    >
                      {hero.name}
                    </Text>
                  </View>
                  <Text className="font-anton text-3xl font-bold text-black">{formatK(hero.price)}</Text>
                </View>
                <Text numberOfLines={2} className="mt-3 text-sm font-medium leading-[22px] text-gray-500">
                  {hero.description}
                </Text>
              </View>
            </Photo>
          </View>
        </View>

        {others.length > 0 ? (
          <View className="mt-12 pt-12" style={{ borderTopWidth: 3, borderTopColor: "#000" }}>
            <DishGrid dishes={others} columns={others.length} gap={isBroad ? 40 : 24}>
              {(dish) => (
                <>
                  <Photo src={dish.imageUrl} ratio={others.length === 1 ? 2 : 1}>
                    <PriceTag price={dish.price} />
                  </Photo>
                  <Text className="mb-1.5 mt-5 px-2 font-anton text-2xl font-bold uppercase leading-[30px] text-black">
                    {dish.name}
                  </Text>
                  <Text numberOfLines={2} className="px-2 text-sm font-medium leading-[22px] text-gray-500">
                    {dish.description}
                  </Text>
                </>
              )}
            </DishGrid>
          </View>
        ) : null}
      </TapRipple>
    </Reveal>
  );
}
