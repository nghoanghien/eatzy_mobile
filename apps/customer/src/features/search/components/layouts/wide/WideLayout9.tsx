import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { ImageWithFallback } from "@repo/ui";
import { Reveal, TapRipple } from "@repo/app-ui";
import type { MagazineLayoutProps } from "../MagazineLayout1";
import { formatK } from "../MagazineHeader";
import { useOpenRestaurant } from "../useOpenRestaurant";
import { DEEP_SHADOW, Kicker, Photo, Title, useFeedSize } from "./parts";

const RIBBON = 116;
const RIBBON_TEXT = 260;

/** Layout 9 on a tablet: the photo fills the card, with a green ribbon and the plates on a sheet over it. */
export default function WideLayout9({ restaurant, dishes, menuCategories }: MagazineLayoutProps) {
  const open = useOpenRestaurant(restaurant.slug);
  const { isBroad, width } = useFeedSize();
  const lead = dishes[0];
  const nameOf = Object.fromEntries((menuCategories || []).map((c) => [c.id, c.name]));

  return (
    <Reveal
      x={30}
      duration={800}
      margin={100}
      className="mb-24 overflow-hidden rounded-[40px] border border-gray-100 bg-white"
      style={{ boxShadow: DEEP_SHADOW }}
    >
      <TapRipple onPress={open}>
        <View style={StyleSheet.absoluteFill}>
          <ImageWithFallback
            src={lead?.imageUrl || ""}
            placeholderMode="horizontal"
            className="h-full w-full"
            containerClassName="h-full w-full"
            contentFit="cover"
          />
        </View>
        <LinearGradient colors={["#064E3B", "#065F46"]} style={styles.ribbon}>
          <View className="items-center justify-center" style={{ height: RIBBON_TEXT }}>
            <View style={{ width: RIBBON_TEXT, transform: [{ rotate: "-90deg" }] }}>
              <Text
                numberOfLines={1}
                className="text-center font-anton text-[10px] font-bold uppercase tracking-[5px] text-amber-500"
              >
                Premium Tasting Series
              </Text>
            </View>
          </View>
          <View className="my-6 h-20 w-px bg-amber-500/30" />
          <View className="rounded-2xl bg-amber-500 px-4 py-3" style={{ boxShadow: DEEP_SHADOW }}>
            <Text className="font-anton text-2xl text-black">{restaurant.rating}</Text>
          </View>
        </LinearGradient>

        <View
          className="my-10 rounded-[40px] border border-gray-100 bg-white/95"
          style={{
            marginLeft: RIBBON - 12,
            width: Math.min(560, width * (isBroad ? 0.48 : 0.62)),
            minHeight: 600,
            padding: isBroad ? 48 : 32,
            boxShadow: DEEP_SHADOW,
          }}
        >
          <View className="mb-3 flex-row items-center gap-3">
            <View className="h-1 w-10 bg-black" />
            <Kicker>Restaurant Feature</Kicker>
          </View>
          <Title size={isBroad ? 52 : 42}>{restaurant.name}</Title>
          {restaurant.address ? (
            <Text
              numberOfLines={1}
              className="mt-3 border-b border-gray-100 pb-4 text-sm font-medium italic text-gray-500"
            >
              {restaurant.address}
            </Text>
          ) : null}
          {restaurant.description ? (
            <Text numberOfLines={2} className="mt-5 text-lg font-medium italic leading-[27px] text-gray-400">
              &quot;{restaurant.description}&quot;
            </Text>
          ) : null}
          <View className="mt-9 gap-8">
            {dishes.slice(1, 4).map((dish) => (
              <View key={dish.id} className="flex-row items-start gap-5">
                <Photo src={dish.imageUrl} radius={24} style={{ width: 80, height: 80 }} />
                <View className="min-w-0 flex-1">
                  <Text
                    numberOfLines={2}
                    className="font-anton text-xl font-bold uppercase leading-[26px] tracking-tight text-black"
                  >
                    {dish.name}
                  </Text>
                  <Text numberOfLines={2} className="mt-1 text-sm font-medium leading-[21px] text-gray-500">
                    {dish.description}
                  </Text>
                  <Text className="mt-1.5 font-anton text-[10px] uppercase tracking-widest text-gray-400">
                    {nameOf[dish.menuCategoryId] || "Main Plate"}
                  </Text>
                </View>
                <Text className="font-anton text-2xl font-bold text-black">{formatK(dish.price)}</Text>
              </View>
            ))}
          </View>
        </View>
      </TapRipple>
    </Reveal>
  );
}

const styles = StyleSheet.create({
  ribbon: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: RIBBON,
    alignItems: "center",
    justifyContent: "center",
    paddingRight: 12,
  },
});
