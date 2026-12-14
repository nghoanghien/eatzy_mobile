import React from "react";
import { Text, View } from "react-native";
import { Reveal, Scrim, TapRipple } from "@repo/app-ui";
import type { MagazineLayoutProps } from "../MagazineLayout1";
import { formatK } from "../MagazineHeader";
import { useOpenRestaurant } from "../useOpenRestaurant";
import { DEEP_SHADOW, DishGrid, Kicker, Photo, Rating, Title, useFeedSize } from "./parts";

interface Look {
  kicker: string;
  footer: string;
  panel: string;
  glow: readonly [string, string];
  ink: string;
  accent: string;
  soft: string;
  line: string;
  star: string;
  chip: string;
  tag: { panel: string; ink: string };
}

const DARK: Look = {
  kicker: "Masterclass Selection",
  footer: "Eatzy Haute Cuisine Selection",
  panel: "#000000",
  glow: ["rgba(245,158,11,0.1)", "rgba(245,158,11,0)"],
  ink: "#FFFFFF",
  accent: "#F59E0B",
  soft: "#9CA3AF",
  line: "rgba(255,255,255,0.1)",
  star: "#FBBF24",
  chip: "bg-white/10 border border-white/10",
  tag: { panel: "#FFFFFF", ink: "#000000" },
};
const CREAM: Look = {
  kicker: "Curated Selection",
  footer: "Eatzy Gourmet Collection",
  panel: "#F5E6D3",
  glow: ["rgba(212,165,116,0.1)", "rgba(212,165,116,0)"],
  ink: "#2C2416",
  accent: "#8B7355",
  soft: "#5A4A3A",
  line: "rgba(212,165,116,0.3)",
  star: "#D4A574",
  chip: "bg-white/50 border border-white/30",
  tag: { panel: "#2C2416", ink: "#FFFFFF" },
};

/** Four plates with two round corners each, in pairs on a panel of one colour. */
function WidePanel({ restaurant, dishes, look }: MagazineLayoutProps & { look: Look }) {
  const open = useOpenRestaurant(restaurant.slug);
  const { isBroad, titleSize } = useFeedSize();

  return (
    <Reveal
      scale={0.95}
      duration={800}
      margin={100}
      className="mb-24 overflow-hidden rounded-[56px]"
      style={{ backgroundColor: look.panel, boxShadow: DEEP_SHADOW }}
    >
      <Scrim to="l" from={look.glow[0]} end={look.glow[1]} style={{ left: undefined, width: "50%" }} />
      <TapRipple onPress={open} style={{ padding: isBroad ? 72 : 40 }}>
        <View
          className="mb-14 flex-row items-end justify-between gap-8 pb-8"
          style={{ borderBottomWidth: 1, borderBottomColor: look.line }}
        >
          <View className="flex-1">
            <Kicker color={look.accent}>{look.kicker}</Kicker>
            <Title size={titleSize} color={look.ink} style={{ marginTop: 10 }}>
              {restaurant.name}
            </Title>
          </View>
          <Rating value={restaurant.rating} ink={look.ink} star={look.star} className={look.chip} />
        </View>

        <DishGrid dishes={dishes.slice(0, 4)} columns={2} gap={isBroad ? 72 : 36} rowGap={56}>
          {(dish, i) => (
            <>
              <Photo
                src={dish.imageUrl}
                ratio={4 / 3}
                radius={0}
                style={{ borderTopRightRadius: 90, borderBottomLeftRadius: 90, borderWidth: 1, borderColor: look.line }}
              >
                <View
                  className="absolute bottom-7 right-7 rounded-2xl px-5 py-2"
                  style={{ backgroundColor: look.tag.panel, transform: [{ rotate: "3deg" }] }}
                >
                  <Text className="font-anton text-2xl" style={{ color: look.tag.ink }}>
                    {formatK(dish.price)}
                  </Text>
                </View>
              </Photo>
              <View className="mt-7 px-4">
                <Text
                  className="mb-1 font-anton text-[10px] font-bold uppercase tracking-widest"
                  style={{ color: look.accent }}
                >
                  Plate 0{i + 1}
                </Text>
                <Title size={isBroad ? 38 : 28} color={look.ink}>
                  {dish.name}
                </Title>
                <Text
                  numberOfLines={2}
                  className="mt-2 text-base font-medium italic leading-[25px]"
                  style={{ color: look.soft }}
                >
                  {dish.description}
                </Text>
              </View>
            </>
          )}
        </DishGrid>

        <View
          className="mt-14 flex-row items-center justify-between gap-8 pt-8"
          style={{ borderTopWidth: 1, borderTopColor: look.line }}
        >
          <Kicker color={look.accent}>{look.footer}</Kicker>
          <Text className="shrink text-right text-sm italic" style={{ color: look.soft, fontFamily: "serif" }}>
            {restaurant.address}
          </Text>
        </View>
      </TapRipple>
    </Reveal>
  );
}

/** Layout 8 on a tablet. */
export const WideLayout8 = (props: MagazineLayoutProps) => <WidePanel {...props} look={DARK} />;

/** Layout 11 on a tablet. */
export const WideLayout11 = (props: MagazineLayoutProps) => <WidePanel {...props} look={CREAM} />;
