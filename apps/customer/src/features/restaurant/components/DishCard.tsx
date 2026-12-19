import React from "react";
import { ActivityIndicator, Text, View } from "react-native";
import type { Dish } from "@repo/types";
import { formatVnd } from "@repo/lib";
import { ImageWithFallback, Info, Minus, Plus, Pressable } from "@repo/ui";
import { Scrim, lift, useIsTablet } from "@repo/app-ui";

const INK_SHADOW = {
  textShadowColor: "rgba(0,0,0,0.8)",
  textShadowOffset: { width: 0, height: 2 },
  textShadowRadius: 8,
};
/** Web: `shadow-lg` in the colour of the button. */
const GLOW = lift(8, "0 10px 15px -3px rgba(120,200,65,0.35)", "#4E9A22");
const SMALL = lift(3, "0 1px 3px rgba(0,0,0,0.2)", "rgba(0,0,0,0.6)");

interface DishCardProps {
  dish: Dish;
  width: number;
  count: number;
  onAdd: () => void;
  onRemove: () => void;
  onPress: () => void;
  isLoading?: boolean;
}

/** Portrait dish tile: photo, gradient, price chip and add / stepper controls. */
export default function DishCard({ dish, width, count, onAdd, onRemove, onPress, isLoading }: DishCardProps) {
  const isTablet = useIsTablet();
  // Not the narrow ones of a tablet that stands
  const isLarge = isTablet && width >= 200;
  const step = isLarge ? "h-8 w-8" : "h-7 w-7";
  const variantGroup =
    (dish.optionGroups ?? []).find((g) =>
      String(g.title || "")
        .toLowerCase()
        .startsWith("variant"),
    ) || null;
  const minPrice =
    variantGroup && Array.isArray(variantGroup.options) && variantGroup.options.length > 0
      ? Number(dish.price || 0) + Math.min(...variantGroup.options.map((v) => Number(v.price || 0)))
      : Number(dish.price || 0);

  return (
    <Pressable
      onPress={onPress}
      className={`relative w-full overflow-hidden bg-white active:scale-[0.98] ${isLarge ? "rounded-[36px]" : "rounded-[28px]"}`}
      style={{ aspectRatio: 4 / 5, ...lift(8, "0 6px 20px rgba(0,0,0,0.14)") }}
    >
      <View className="absolute inset-0">
        <ImageWithFallback
          src={dish.imageUrl || ""}
          placeholderMode="vertical"
          className="w-full h-full"
          contentFit="cover"
        />
        <Scrim
          to="t"
          from="rgba(0,0,0,1)"
          via="rgba(0,0,0,0.4)"
          end="rgba(0,0,0,0)"
          style={{ top: undefined, height: "70%" }}
        />
        <Scrim to="b" from="rgba(0,0,0,0.2)" end="rgba(0,0,0,0)" style={{ bottom: undefined, height: 96 }} />
      </View>
      {/* A fine line of light around the photo, which keeps a dark one apart from the page */}
      <View
        pointerEvents="none"
        className={`absolute inset-0 border border-white/15 ${isLarge ? "rounded-[36px]" : "rounded-[28px]"}`}
      />

      {dish.isAvailable === false && (
        <View className="absolute inset-0 z-20 bg-black/60 items-center justify-center">
          <Text className="text-white text-sm font-black uppercase tracking-[3px] border-2 border-white/30 px-4 py-2 rounded-full">
            Out of Stock
          </Text>
        </View>
      )}

      {isTablet ? (
        <View
          className={`absolute z-10 items-center justify-center rounded-full border border-white/30 bg-black/25 ${isLarge ? "right-4 top-4 h-9 w-9" : "right-3 top-3 h-8 w-8"}`}
        >
          <Info size={isLarge ? 16 : 14} color="#fff" />
        </View>
      ) : null}

      <View className={`flex-1 justify-end z-10 ${isLarge ? "p-4" : "p-3"}`}>
        <View className={isLarge ? "gap-4" : "gap-2"}>
          <View className={isLarge ? "gap-1" : "gap-0.5"}>
            <Text
              numberOfLines={2}
              className={`font-anton font-semibold text-white uppercase tracking-wide ${isLarge ? "text-xl leading-[27px]" : isTablet ? "text-[15px] leading-[22px]" : "text-base leading-5"}`}
              style={INK_SHADOW}
            >
              {dish.name}
            </Text>
            <Text
              numberOfLines={1}
              className={`font-medium ${isLarge ? "text-xs text-white/70" : "text-[9px] text-white/50"}`}
              style={INK_SHADOW}
            >
              {dish.description}
            </Text>
          </View>

          <View className="flex-row items-center justify-between gap-1">
            <View
              className={`bg-white border border-white/20 ${isLarge ? "px-3 py-1.5 rounded-[16px]" : "px-2.5 py-1 rounded-[14px]"}`}
              style={SMALL}
            >
              <Text
                className={`font-black font-anton uppercase text-primary ${isLarge ? "text-lg leading-[26px]" : "text-[13px]"}`}
              >
                {formatVnd(minPrice)}
              </Text>
            </View>

            {count > 0 ? (
              <View
                className={`flex-row items-center rounded-full border border-white/10 bg-black/40 ${isLarge ? "gap-2 p-1" : "gap-1 p-0.5"}`}
              >
                <Pressable
                  disabled={isLoading}
                  onPress={onRemove}
                  className={`${step} rounded-full bg-white/10 items-center justify-center`}
                  style={{ opacity: isLoading ? 0.5 : 1 }}
                >
                  {isLoading ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Minus size={isLarge ? 16 : 12} color="#fff" />
                  )}
                </Pressable>
                <Text
                  className={`font-black text-white text-center font-anton ${isLarge ? "min-w-[20px] text-sm" : "min-w-[16px] text-xs"}`}
                >
                  {count}
                </Text>
                <Pressable
                  onPress={onAdd}
                  className={`${step} rounded-full bg-primary items-center justify-center`}
                  style={GLOW}
                >
                  <Plus size={isLarge ? 16 : 12} color="#fff" />
                </Pressable>
              </View>
            ) : (
              <Pressable
                onPress={onAdd}
                className={`bg-primary items-center justify-center border border-white/20 active:scale-90 ${isLarge ? "h-10 w-10 rounded-2xl" : "h-8 w-8 rounded-xl"}`}
                style={GLOW}
              >
                <Plus size={isLarge ? 20 : 16} color="#fff" strokeWidth={3} />
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </Pressable>
  );
}
