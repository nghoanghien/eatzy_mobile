import React from "react";
import { ScrollView, Text, View } from "react-native";
import { useColumns, usePageWidth } from "@repo/app-ui";
import type { CartItem, Dish, MenuCategory } from "@repo/types";
import { CheckCircle2, Pressable } from "@repo/ui";
import DishCard from "./DishCard";

interface RestaurantCategoryTabsProps {
  categories: MenuCategory[];
  activeCategoryId: string | null;
  onSelect: (id: string) => void;
}

/** Sticky horizontal category tabs (scroll-spy highlights the active one). */
export function RestaurantCategoryTabs({ categories, activeCategoryId, onSelect }: RestaurantCategoryTabsProps) {
  return (
    <View className="bg-[#F7F7F7] border-b-2 border-gray-300">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 24, paddingHorizontal: 16, paddingVertical: 16 }}>
        {categories.map((c, idx) => (
          <Pressable
            key={c.id && c.id !== "NaN" ? c.id : `cat-tab-${idx}`}
            sound="tap"
            onPress={() => onSelect(c.id)}
            className="pb-1"
          >
            <Text
              className={`text-[20px] font-bold uppercase font-anton ${activeCategoryId === c.id ? "text-[#1A1A1A]" : "text-gray-400"}`}
              style={{ letterSpacing: -0.2 }}
            >
              {c.name}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

interface RestaurantMenuProps {
  categories: MenuCategory[];
  allDishes: Dish[];
  cartItems: CartItem[];
  isUpdating: boolean;
  onDishPress: (dish: Dish) => void;
  updateItemQuantity: (id: number, quantity: number) => Promise<unknown>;
  removeItem: (id: number) => Promise<unknown>;
  onSectionLayout: (categoryId: string, y: number) => void;
}

/** Category sections with a grid of dish cards, two in a row on a phone. */
export function RestaurantMenu({
  categories,
  allDishes,
  cartItems,
  isUpdating,
  onDishPress,
  updateItemQuantity,
  removeItem,
  onSectionLayout,
}: RestaurantMenuProps) {
  const columns = Math.max(2, useColumns(210, 6));
  const cardWidth = (usePageWidth() - 12 - (columns - 1) * 6) / columns;
  const getDishCount = (dishId: string) =>
    cartItems.filter((item) => String(item.dish.id) === dishId).reduce((sum, item) => sum + item.quantity, 0);
  const getCartItem = (dishId: string) => cartItems.find((item) => String(item.dish.id) === dishId);

  return (
    <View className="px-1.5 gap-12">
      {categories.map((c, idx) => {
        const dishes = allDishes.filter((dish) => dish.menuCategoryId === c.id);
        return (
          <View
            key={c.id && c.id !== "NaN" ? c.id : `cat-${idx}`}
            onLayout={(e) => onSectionLayout(c.id, e.nativeEvent.layout.y)}
          >
            <View className="items-center mb-6">
              <Text className="text-[20px] font-bold text-[#1A1A1A] uppercase tracking-wide font-anton">{c.name}</Text>
            </View>

            <View className="flex-row flex-wrap" style={{ gap: 6 }}>
              {dishes.map((d) => {
                const cartItem = getCartItem(d.id);
                return (
                  <View key={d.id} style={{ width: cardWidth }}>
                    <DishCard
                      dish={d}
                      count={getDishCount(d.id)}
                      isLoading={isUpdating}
                      onAdd={() => onDishPress(d)}
                      onPress={() => onDishPress(d)}
                      onRemove={async () => {
                        if (!cartItem) return;
                        if (cartItem.quantity <= 1) await removeItem(cartItem.id);
                        else await updateItemQuantity(cartItem.id, cartItem.quantity - 1);
                      }}
                    />
                  </View>
                );
              })}
            </View>
          </View>
        );
      })}

      <View className="pb-28 flex-row items-center justify-center gap-4 opacity-60">
        <View className="h-px bg-gray-300 w-20" />
        <View className="items-center gap-2">
          <CheckCircle2 size={14} color="#9CA3AF" />
          <Text className="text-[14px] font-bold text-gray-400 uppercase font-anton">End of list</Text>
        </View>
        <View className="h-px bg-gray-300 w-20" />
      </View>
    </View>
  );
}
