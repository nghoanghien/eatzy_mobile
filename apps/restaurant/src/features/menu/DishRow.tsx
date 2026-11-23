import React, { memo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { ShimmerBox } from "@repo/app-ui";
import { MICRO, vnd } from "@repo/app-ui/kit";
import { Edit2, ImageWithFallback, Pressable, Trash2 } from "@repo/ui";
import type { DishDto } from "@/services/restaurant-api/menu";

export const DISH_HEIGHT = 140;

interface DishRowProps {
  dish: DishDto;
  onOpen: (dish: DishDto) => void;
  onDelete: (dish: DishDto) => void;
}

export const DishRow = memo(function DishRow({ dish, onOpen, onDelete }: DishRowProps) {
  const isOut = dish.availabilityQuantity <= 0;
  return (
    <Pressable
      onPress={() => onOpen(dish)}
      accessibilityRole="button"
      accessibilityLabel={`${dish.name}, ${vnd(dish.price)}${isOut ? ", out of stock" : ""}`}
      className="flex-row overflow-hidden rounded-[40px] border-2 border-gray-100 bg-white active:scale-[0.98]"
      style={styles.card}
    >
      <View style={styles.photo}>
        <ImageWithFallback
          source={dish.imageUrl}
          placeholderMode="vertical"
          containerClassName="h-full w-full"
          className={`h-full w-full ${isOut ? "opacity-50" : ""}`}
          contentFit="cover"
        />
        <View className={`absolute bottom-3 left-3 rounded-full px-2.5 py-1 ${isOut ? "bg-red-500" : "bg-black/60"}`}>
          <Text className="text-[10px] font-bold text-white">
            {isOut ? "Out of stock" : `Quantity: ${dish.availabilityQuantity}`}
          </Text>
        </View>
      </View>
      <View className="flex-1 justify-between py-3 pl-4 pr-3">
        <View>
          <Text className={MICRO}>Dish</Text>
          <Text numberOfLines={1} className="mt-0.5 text-base font-bold tracking-tight text-[#1A1A1A]">
            {dish.name}
          </Text>
          {dish.description ? (
            <Text numberOfLines={1} className="mt-0.5 text-xs italic text-gray-400">
              {dish.description}
            </Text>
          ) : null}
        </View>
        <View className="flex-row items-end justify-between">
          <View>
            <Text className={MICRO}>Price</Text>
            <Text className="font-anton text-xl font-bold leading-[28px] text-primary">{vnd(dish.price)}</Text>
          </View>
          <View className="flex-row gap-2">
            <View className="h-10 w-10 items-center justify-center rounded-2xl bg-gray-100">
              <Edit2 size={16} color="#4B5563" />
            </View>
            <Pressable
              onPress={() => onDelete(dish)}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityLabel={`Delete ${dish.name}`}
              className="h-10 w-10 items-center justify-center rounded-2xl bg-red-50 active:scale-90"
            >
              <Trash2 size={16} color="#EF4444" />
            </Pressable>
          </View>
        </View>
      </View>
    </Pressable>
  );
});

export const DishShimmer = () => (
  <View className="flex-row overflow-hidden rounded-[40px] border-2 border-gray-100 bg-white" style={styles.card}>
    <ShimmerBox style={styles.photo} />
    <View className="flex-1 justify-between p-4">
      <View className="gap-2">
        <ShimmerBox className="h-3 w-10 rounded-full" />
        <ShimmerBox className="h-4 w-3/4 rounded-full" />
        <ShimmerBox className="h-3 w-1/2 rounded-full" />
      </View>
      <ShimmerBox className="h-6 w-24 rounded-full" />
    </View>
  </View>
);

const styles = StyleSheet.create({
  card: { height: DISH_HEIGHT, boxShadow: "0 0 25px rgba(0,0,0,0.05)" },
  photo: { width: 136, height: "100%" },
});
