import React from "react";
import { Text, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import type { Dish } from "@repo/types";
import { ImageWithFallback, Star } from "@repo/ui";
import { Reveal, lift, usePageSide, usePageWidth } from "@repo/app-ui";
import { formatK } from "../MagazineHeader";

/** The widest the feed gets on a tablet, and the least space at its sides. */
export const FEED_WIDTH = 1240;
export const FEED_SIDE = 32;

export const SOFT_SHADOW = lift(6, "0 8px 16px rgba(0,0,0,0.12)");
export const FAINT_SHADOW = lift(6, "0 20px 50px rgba(0,0,0,0.05)", "rgba(0,0,0,0.2)");
export const DEEP_SHADOW = lift(16, "0 25px 50px -12px rgba(0,0,0,0.25)");

/** The room that a layout has, and how large its title may be in it. */
export function useFeedSize() {
  const width = usePageWidth() - 2 * usePageSide(FEED_WIDTH, FEED_SIDE);
  return { width, isBroad: width >= 960, titleSize: Math.round(Math.min(88, Math.max(56, width * 0.078))) };
}

interface TitleProps {
  size: number;
  color?: string;
  style?: StyleProp<TextStyle>;
  children: React.ReactNode;
}

export function Title({ size, color = "#000", style, children }: TitleProps) {
  return (
    <Text
      className="font-anton font-bold uppercase"
      style={[{ fontSize: size, lineHeight: Math.round(size * 1.16), letterSpacing: -0.02 * size, color }, style]}
    >
      {children}
    </Text>
  );
}

export function Kicker({ color = "#D97706", children }: { color?: string; children: string }) {
  return (
    <Text className="font-anton text-[10px] font-bold uppercase tracking-[4px]" style={{ color }}>
      {children}
    </Text>
  );
}

interface RatingProps {
  value?: number;
  ink?: string;
  star?: string;
  className?: string;
}

export function Rating({ value, ink = "#FFF", star = "#FBBF24", className = "bg-black" }: RatingProps) {
  return (
    <View className={`flex-row items-center gap-2 rounded-2xl px-5 py-2 ${className}`}>
      <Star size={18} color={star} fill={star} />
      <Text className="font-anton text-2xl font-bold" style={{ color: ink }}>
        {value}
      </Text>
    </View>
  );
}

interface PhotoProps {
  src?: string | null;
  ratio?: number;
  radius?: number;
  shadow?: ViewStyle;
  style?: StyleProp<ViewStyle>;
  /** On top of the photo. */
  children?: React.ReactNode;
}

export function Photo({ src, ratio, radius = 32, shadow = SOFT_SHADOW, style, children }: PhotoProps) {
  return (
    <View className="overflow-hidden bg-gray-100" style={[{ aspectRatio: ratio, borderRadius: radius }, shadow, style]}>
      <ImageWithFallback
        src={src || ""}
        placeholderMode="horizontal"
        className="h-full w-full"
        containerClassName="h-full w-full"
        contentFit="cover"
        transition={250}
      />
      {children}
    </View>
  );
}

/** In a corner of a photo. */
export function PriceTag({ price, isLight = false }: { price: number; isLight?: boolean }) {
  return (
    <View className={`absolute right-4 top-4 rounded-xl px-4 py-2 ${isLight ? "bg-white/90" : "bg-black/80"}`}>
      <Text className={`font-anton ${isLight ? "text-xl text-black" : "text-sm text-white"}`}>{formatK(price)}</Text>
    </View>
  );
}

interface DishGridProps {
  dishes: Dish[];
  columns: number;
  gap: number;
  rowGap?: number;
  children: (dish: Dish, index: number) => React.ReactNode;
}

/** Rows of cells of one width; what is missing in the last one stays empty. */
export function DishGrid({ dishes, columns, gap, rowGap = gap, children }: DishGridProps) {
  const rows = Array.from({ length: Math.ceil(dishes.length / columns) }, (_, row) =>
    dishes.slice(row * columns, (row + 1) * columns),
  );
  return (
    <View style={{ gap: rowGap }}>
      {rows.map((row, r) => (
        <View key={row[0]!.id} className="flex-row" style={{ gap }}>
          {row.map((dish, c) => (
            <Reveal key={dish.id} y={30} delay={c * 100} className="flex-1">
              {children(dish, r * columns + c)}
            </Reveal>
          ))}
          {Array.from({ length: columns - row.length }, (_, i) => (
            <View key={i} className="flex-1" />
          ))}
        </View>
      ))}
    </View>
  );
}
