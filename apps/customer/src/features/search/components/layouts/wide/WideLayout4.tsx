import React from "react";
import { Text, View } from "react-native";
import type { Dish } from "@repo/types";
import { Reveal, TapRipple } from "@repo/app-ui";
import type { MagazineLayoutProps } from "../MagazineLayout1";
import { splitInSections } from "../MagazineLayout4";
import { formatK } from "../MagazineHeader";
import { useOpenRestaurant } from "../useOpenRestaurant";
import { Kicker, Photo, Rating, Title, useFeedSize } from "./parts";

interface SectionProps {
  no: string;
  title: string;
  dishes: Dish[];
  isBroad: boolean;
}

function Section({ no, title, dishes, isBroad }: SectionProps) {
  if (dishes.length === 0) return null;
  const photo = isBroad ? 144 : 104;
  return (
    <View className="flex-1">
      <View className="mb-10 pl-6" style={{ borderLeftWidth: 6, borderLeftColor: "#000" }}>
        <Text className="mb-1 font-anton text-[10px] font-bold uppercase tracking-[3px] text-gray-400">
          Section {no}
        </Text>
        <Title size={isBroad ? 48 : 38}>{title}</Title>
      </View>
      <View className="gap-9">
        {dishes.map((dish, i) => (
          <Reveal key={dish.id} y={30} delay={i * 100} className="flex-row items-center gap-5">
            <Photo src={dish.imageUrl} radius={28} style={{ width: photo, height: photo }} />
            <View className="min-w-0 flex-1 gap-1">
              <Text
                numberOfLines={2}
                className="font-anton font-bold uppercase tracking-tight text-black"
                style={isBroad ? { fontSize: 24, lineHeight: 30 } : { fontSize: 19, lineHeight: 25 }}
              >
                {dish.name}
              </Text>
              <Text className="font-anton text-xl text-amber-600">{formatK(dish.price)}</Text>
              <Text numberOfLines={2} className="text-sm font-medium leading-[21px] text-gray-400">
                {dish.description}
              </Text>
            </View>
          </Reveal>
        ))}
      </View>
    </View>
  );
}

/** Layout 4 on a tablet: its two sections side by side. */
export default function WideLayout4({ restaurant, dishes, menuCategories }: MagazineLayoutProps) {
  const open = useOpenRestaurant(restaurant.slug);
  const { isBroad, titleSize } = useFeedSize();
  const { first, second } = splitInSections(dishes, menuCategories);

  return (
    <Reveal y={30} duration={600} margin={100} className="mb-24">
      <View className="mb-10 items-center border-b border-black/5 pb-8">
        <View className="mb-8 h-1 w-full bg-black" />
        <Kicker>Contemporary Dining Selection</Kicker>
        <Title size={titleSize} style={{ textAlign: "center", marginVertical: 16 }}>
          {restaurant.name}
        </Title>
        <View className="flex-row items-center gap-8">
          <Rating value={restaurant.rating} />
          <View className="h-8 w-px bg-gray-200" />
          <Text className="max-w-[320px] shrink text-sm font-medium italic leading-[20px] text-gray-500">
            {restaurant.address}
          </Text>
        </View>
      </View>
      <Text className="mb-14 max-w-[768px] self-center text-center text-xl font-medium italic leading-[32px] text-gray-400">
        &quot;{restaurant.description}&quot;
      </Text>
      <TapRipple onPress={open} className={`flex-row ${isBroad ? "gap-20" : "gap-10"}`}>
        <Section no="01" title={menuCategories[0]?.name || "Highlights"} dishes={first} isBroad={isBroad} />
        <Section
          no="02"
          title={menuCategories[1]?.name || menuCategories[0]?.name || "Selection"}
          dishes={second}
          isBroad={isBroad}
        />
      </TapRipple>
    </Reveal>
  );
}
