import React, { useState } from "react";
import { Text, View } from "react-native";
import { Reveal, TapRipple } from "@repo/app-ui";
import type { MagazineLayoutProps } from "../MagazineLayout1";
import { formatK } from "../MagazineHeader";
import { useOpenRestaurant } from "../useOpenRestaurant";
import { DEEP_SHADOW, Photo, Title, useFeedSize } from "./parts";

const RULE = 3;
const SPINE = 112;

/** The name of the restaurant, written upwards along the frame. */
function Spine({ name, rating }: { name: string; rating?: number }) {
  const [height, setHeight] = useState(0);
  const length = Math.max(0, height - 150);
  return (
    <View
      className="items-center bg-black pt-8"
      style={{ width: SPINE }}
      onLayout={(e) => setHeight(Math.round(e.nativeEvent.layout.height))}
    >
      <View className="rounded-2xl bg-amber-500 px-4 py-2">
        <Text className="font-anton text-2xl font-bold text-black">{rating}</Text>
      </View>
      {length > 0 ? (
        <View
          className="absolute justify-center"
          style={{
            width: length,
            height: SPINE,
            left: (SPINE - length) / 2,
            top: 126 + (length - SPINE) / 2,
            transform: [{ rotate: "-90deg" }],
          }}
        >
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            className="font-anton font-bold uppercase text-white"
            style={{ fontSize: 60, lineHeight: 78 }}
          >
            {name}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

/** Layout 6 on a tablet: a heavy frame with the name along its side. */
export default function WideLayout6({ restaurant, dishes }: MagazineLayoutProps) {
  const open = useOpenRestaurant(restaurant.slug);
  const { isBroad } = useFeedSize();
  const hero = dishes[0];
  if (!hero) return null;
  const grid = dishes.slice(1, 5);
  const pairs = dishes.slice(5, 7);
  const pad = isBroad ? 40 : 24;

  return (
    <Reveal
      y={30}
      duration={700}
      margin={100}
      className="mb-24 overflow-hidden rounded-[40px] bg-white"
      style={{ borderWidth: RULE, borderColor: "#000", boxShadow: "0 20px 50px rgba(0,0,0,0.05)" }}
    >
      <TapRipple onPress={open} className="flex-row">
        <Spine name={restaurant.name} rating={restaurant.rating} />
        <View className="flex-1">
          <View className="flex-row items-center" style={{ padding: pad, gap: pad }}>
            <View className="flex-1">
              <Title size={isBroad ? 96 : 64} color="#F59E0B">
                01
              </Title>
              <Text className="mb-2 mt-3 font-anton text-[10px] font-bold uppercase tracking-[3.2px] text-gray-400">
                Master Plate Selection
              </Text>
              <Title size={isBroad ? 40 : 28}>{hero.name}</Title>
              <Text numberOfLines={3} className="mt-3 text-base font-medium italic leading-[25px] text-gray-500">
                &quot;{hero.description}&quot;
              </Text>
              <View className="mt-6 self-start rounded-2xl bg-black px-6 py-2.5">
                <Text className="font-anton text-lg uppercase tracking-widest text-white">Explore Now</Text>
              </View>
            </View>
            <Photo
              src={hero.imageUrl}
              ratio={isBroad ? 4 / 3 : 1}
              radius={36}
              shadow={DEEP_SHADOW}
              style={{ flex: isBroad ? 1.4 : 1.2 }}
            >
              <View className="absolute right-6 top-6 rounded-[20px] border border-white/40 bg-white/90 px-5 py-3">
                <Text className="font-anton text-2xl text-black">{formatK(hero.price)}</Text>
              </View>
            </Photo>
          </View>

          {grid.length > 0 ? (
            <View className="flex-row" style={{ borderTopWidth: RULE, borderTopColor: "#000" }}>
              {grid.map((dish, i) => (
                <View
                  key={dish.id}
                  className="flex-1"
                  style={{
                    padding: isBroad ? 28 : 16,
                    borderRightWidth: i < grid.length - 1 ? RULE : 0,
                    borderRightColor: "#000",
                  }}
                >
                  <Title size={isBroad ? 44 : 32} color="#E5E7EB">
                    {String(i + 2).padStart(2, "0")}
                  </Title>
                  <Photo
                    src={dish.imageUrl}
                    ratio={grid.length > 1 ? 1 : 2.4}
                    radius={20}
                    style={{ marginVertical: 14 }}
                  />
                  <Text
                    numberOfLines={1}
                    className="font-anton text-base font-bold uppercase leading-[22px] tracking-tight text-black"
                  >
                    {dish.name}
                  </Text>
                  <Text className="font-anton text-xl font-bold text-amber-600">{formatK(dish.price)}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {pairs.length > 0 ? (
            <View className="flex-row" style={{ borderTopWidth: RULE, borderTopColor: "#000" }}>
              {pairs.map((dish, i) => (
                <View
                  key={dish.id}
                  className="flex-1 flex-row items-center gap-6"
                  style={{
                    padding: pad,
                    borderRightWidth: i < pairs.length - 1 ? RULE : 0,
                    borderRightColor: "#000",
                  }}
                >
                  <Photo src={dish.imageUrl} radius={28} style={{ width: isBroad ? 180 : 116, aspectRatio: 1 }} />
                  <View className="min-w-0 flex-1">
                    <Title size={isBroad ? 56 : 36} color="#E5E7EB">
                      {String(i + 6).padStart(2, "0")}
                    </Title>
                    <Text
                      numberOfLines={2}
                      className="my-1 font-anton font-bold uppercase tracking-tighter text-black"
                      style={isBroad ? { fontSize: 28, lineHeight: 36 } : { fontSize: 19, lineHeight: 25 }}
                    >
                      {dish.name}
                    </Text>
                    <Text className="font-anton text-2xl font-bold text-amber-600">{formatK(dish.price)}</Text>
                  </View>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </TapRipple>
    </Reveal>
  );
}
