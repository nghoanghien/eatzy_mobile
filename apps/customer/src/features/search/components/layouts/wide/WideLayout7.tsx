import React from "react";
import { Text, View } from "react-native";
import { Reveal, TapRipple } from "@repo/app-ui";
import type { MagazineLayoutProps } from "../MagazineLayout1";
import { useOpenRestaurant } from "../useOpenRestaurant";
import { DEEP_SHADOW, DishGrid, Kicker, Photo, PriceTag, Rating, Title, useFeedSize } from "./parts";

/** Layout 7 on a tablet: three tall plates in a row. */
export default function WideLayout7({ restaurant, dishes }: MagazineLayoutProps) {
  const open = useOpenRestaurant(restaurant.slug);
  const { isBroad, titleSize } = useFeedSize();
  const plates = dishes.slice(0, 3);

  return (
    <Reveal
      y={30}
      duration={800}
      margin={100}
      className="mb-24 overflow-hidden rounded-[40px] border border-gray-100 bg-[#fafafa]"
      style={{ boxShadow: DEEP_SHADOW }}
    >
      <TapRipple onPress={open} style={{ padding: isBroad ? 56 : 32 }}>
        <View
          className="mb-12 flex-row items-end justify-between gap-8 pb-10"
          style={{ borderBottomWidth: 3, borderBottomColor: "#000" }}
        >
          <View className="flex-1">
            <Kicker>Contemporary Series</Kicker>
            <Title size={titleSize} style={{ marginTop: 8 }}>
              {restaurant.name}
            </Title>
          </View>
          <View className="items-end">
            <Rating value={restaurant.rating} />
            <Text
              className="mt-4 max-w-[220px] text-right text-sm italic text-gray-400"
              style={{ fontFamily: "serif" }}
            >
              &quot;{restaurant.description}&quot;
            </Text>
          </View>
        </View>

        <DishGrid dishes={plates} columns={Math.max(1, plates.length)} gap={isBroad ? 40 : 20}>
          {(dish, i) => (
            <View className="items-center">
              <Photo
                src={dish.imageUrl}
                ratio={plates.length === 1 ? 2 : 3 / 4}
                shadow={DEEP_SHADOW}
                style={{ width: "100%" }}
              >
                <PriceTag price={dish.price} isLight />
              </Photo>
              <Text className="mb-1 mt-6 font-anton text-[10px] font-bold uppercase tracking-widest text-gray-300">
                Plate {String(i + 1).padStart(2, "0")}
              </Text>
              <Text
                numberOfLines={1}
                className="px-2 font-anton text-2xl font-bold uppercase leading-[32px] tracking-tight text-black"
              >
                {dish.name}
              </Text>
              <Text
                numberOfLines={2}
                className="mt-1 px-3 text-center text-sm font-medium italic leading-[21px] text-gray-500"
              >
                {dish.description}
              </Text>
            </View>
          )}
        </DishGrid>

        <View className="mt-12 flex-row items-center justify-between border-t border-gray-100 pt-8">
          <Text className="font-anton text-[10px] font-bold uppercase tracking-[3px] text-gray-300">
            Eatzy Gourmet Selection
          </Text>
          <View className="flex-row gap-2">
            {[0, 1, 2].map((i) => (
              <View key={i} className={`h-1 w-8 rounded-full ${i === 0 ? "bg-black" : "bg-gray-200"}`} />
            ))}
          </View>
        </View>
      </TapRipple>
    </Reveal>
  );
}
