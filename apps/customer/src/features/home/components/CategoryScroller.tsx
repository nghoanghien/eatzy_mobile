import React from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { cn } from "@repo/ui";
import { CATEGORIES } from "../hooks/useHomePage";

export const LocationBanner: React.FC<{ address?: string }> = ({ address }) => {
  return (
    <View className="mx-4 my-2 p-3 bg-dark-card border border-dark-border rounded-2xl flex-row items-center justify-between">
      <View className="flex-row items-center gap-2 flex-1 mr-2">
        <Text className="text-lime-400 text-sm">📍</Text>
        <Text className="text-gray-300 text-xs font-medium" numberOfLines={1}>
          {address || "Khu Công Nghệ Cao, TP. Thủ Đức, TP. Hồ Chí Minh"}
        </Text>
      </View>
      <View className="bg-lime-500/10 border border-lime-500/30 px-2 py-0.5 rounded-full">
        <Text className="text-lime-400 text-[10px] font-bold">Giao tận nơi</Text>
      </View>
    </View>
  );
};

export const CategoryScroller: React.FC<{
  selectedCategory: string;
  onSelectCategory: (id: string) => void;
}> = ({ selectedCategory, onSelectCategory }) => {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerClassName="px-4 py-2 gap-2"
    >
      {CATEGORIES.map((cat) => {
        const isSelected = selectedCategory === cat.id;
        return (
          <TouchableOpacity
            key={cat.id}
            onPress={() => onSelectCategory(cat.id)}
            className={cn(
              "flex-row items-center gap-1.5 px-4 py-2 rounded-full border border-dark-border bg-dark-card",
              isSelected && "bg-lime-500 border-lime-500"
            )}
          >
            <Text className="text-sm">{cat.icon}</Text>
            <Text
              className={cn(
                "text-xs font-semibold",
                isSelected ? "text-black font-bold" : "text-gray-300"
              )}
            >
              {cat.name}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};
