import React from "react";
import { ActivityIndicator, Text, View } from "react-native";
import type { Dish } from "@repo/types";
import { formatVnd } from "@repo/lib";
import { ImageWithFallback, Info, Minus, Plus, Pressable } from "@repo/ui";
import { Scrim } from "@/components/ui/Scrim";

interface DishCardProps {
  dish: Dish;
  count: number;
  onAdd: () => void;
  onRemove: () => void;
  onPress: () => void;
  isLoading?: boolean;
}

/** Portrait dish tile: photo, gradient, price chip and add / stepper controls. */
export default function DishCard({ dish, count, onAdd, onRemove, onPress, isLoading }: DishCardProps) {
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
      className="relative w-full overflow-hidden rounded-[28px] bg-white active:scale-[0.98]"
      style={{ aspectRatio: 4 / 5, boxShadow: "0 0 20px rgba(0,0,0,0.08)" }}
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

      {dish.isAvailable === false && (
        <View className="absolute inset-0 z-20 bg-black/60 items-center justify-center">
          <Text className="text-white text-sm font-black uppercase tracking-[3px] border-2 border-white/30 px-4 py-2 rounded-full">
            Out of Stock
          </Text>
        </View>
      )}

      <View className="flex-1 p-3 justify-between z-10">
        <View className="items-end">
          <Pressable
            onPress={onPress}
            className="w-8 h-8 rounded-3xl bg-white/10 border border-white/20 items-center justify-center"
          >
            <Info size={14} color="#fff" />
          </Pressable>
        </View>

        <View className="gap-2">
          <View className="gap-0.5">
            <Text
              numberOfLines={2}
              className="text-base font-anton font-semibold text-white uppercase tracking-wide leading-5"
              style={{
                textShadowColor: "rgba(0,0,0,0.8)",
                textShadowOffset: { width: 0, height: 2 },
                textShadowRadius: 8,
              }}
            >
              {dish.name}
            </Text>
            <Text numberOfLines={1} className="text-[9px] text-white/50 font-medium">
              {dish.description}
            </Text>
          </View>

          <View className="flex-row items-center justify-between gap-1">
            <View className="bg-white/95 px-2.5 py-1 rounded-[14px] border border-white/20">
              <Text className="text-[13px] font-black font-anton uppercase text-primary">{formatVnd(minPrice)}</Text>
            </View>

            {count > 0 ? (
              <View className="flex-row items-center gap-1 bg-black/40 border border-white/10 rounded-full p-0.5">
                <Pressable
                  disabled={isLoading}
                  onPress={onRemove}
                  className="w-7 h-7 rounded-full bg-white/10 items-center justify-center"
                  style={{ opacity: isLoading ? 0.5 : 1 }}
                >
                  {isLoading ? <ActivityIndicator size="small" color="#fff" /> : <Minus size={12} color="#fff" />}
                </Pressable>
                <Text className="text-xs font-black text-white min-w-[16px] text-center font-anton">{count}</Text>
                <Pressable onPress={onAdd} className="w-7 h-7 rounded-full bg-primary items-center justify-center">
                  <Plus size={12} color="#fff" />
                </Pressable>
              </View>
            ) : (
              <Pressable
                onPress={onAdd}
                className="w-8 h-8 rounded-xl bg-primary items-center justify-center border border-white/20 active:scale-90"
              >
                <Plus size={16} color="#fff" strokeWidth={3} />
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </Pressable>
  );
}
