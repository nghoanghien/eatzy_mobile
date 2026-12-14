import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { ImageWithFallback } from "@repo/ui";
import { Reveal, TapRipple } from "@repo/app-ui";
import type { MagazineLayoutProps } from "../MagazineLayout1";
import { useOpenRestaurant } from "../useOpenRestaurant";
import { DEEP_SHADOW, DishGrid, Kicker, Photo, PriceTag, Rating, Title, useFeedSize } from "./parts";

/** Layout 10 on a tablet: the restaurant on a sheet over its photo, four dishes in a row under it. */
export default function WideLayout10({ restaurant, dishes }: MagazineLayoutProps) {
  const open = useOpenRestaurant(restaurant.slug);
  const { isBroad } = useFeedSize();
  const top = dishes.slice(0, 4);

  return (
    <Reveal y={30} duration={800} margin={100} className="mb-24">
      <TapRipple onPress={open}>
        <View
          className="overflow-hidden rounded-[40px]"
          style={{ minHeight: 480, borderWidth: 3, borderColor: "#000", boxShadow: DEEP_SHADOW }}
        >
          <View style={StyleSheet.absoluteFill}>
            <ImageWithFallback
              src={restaurant.imageUrl ?? ""}
              placeholderMode="horizontal"
              className="h-full w-full"
              containerClassName="h-full w-full"
              contentFit="cover"
            />
          </View>
          <View
            className="flex-1 justify-center rounded-r-[40px] bg-white/95"
            style={{ width: isBroad ? "46%" : "56%", padding: isBroad ? 52 : 36 }}
          >
            <View className="mb-5 flex-row items-center gap-3">
              <View className="h-1 w-12 bg-black" />
              <Kicker>Editorial Pick</Kicker>
            </View>
            <Title size={isBroad ? 54 : 44}>{restaurant.name}</Title>
            <View className="my-6 flex-row items-center gap-4">
              <Rating value={restaurant.rating} />
              <View className="h-6 w-px bg-gray-200" />
              <Text numberOfLines={2} className="flex-1 text-sm font-medium italic text-gray-400">
                {restaurant.address}
              </Text>
            </View>
            <Text className="text-base font-medium italic leading-[26px] text-gray-500">
              &quot;{restaurant.description}&quot;
            </Text>
          </View>
        </View>

        {top.length > 0 ? (
          <View className="mt-10">
            <DishGrid dishes={top} columns={top.length} gap={isBroad ? 32 : 20}>
              {(dish) => (
                <>
                  <Photo src={dish.imageUrl} ratio={top.length > 1 ? 1 : 2}>
                    <PriceTag price={dish.price} />
                  </Photo>
                  <Text
                    numberOfLines={2}
                    className="mb-1.5 mt-5 px-2 font-anton text-xl font-bold uppercase leading-[26px] text-black"
                  >
                    {dish.name}
                  </Text>
                  <Text numberOfLines={2} className="px-2 text-sm font-medium leading-[21px] text-gray-400">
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
