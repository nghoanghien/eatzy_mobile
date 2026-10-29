import React, { memo, useCallback } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { List, ImageWithFallback } from "@repo/ui";

export interface RestaurantItem {
  id: string | number;
  name: string;
  image?: string;
  coverImage?: string;
  rating?: number | string;
  cuisine?: string;
  address?: string;
  deliveryTime?: string;
}

export interface DishItem {
  id: string | number;
  name: string;
  desc?: string;
  description?: string;
  price: number;
  image?: string;
  imageUrl?: string;
}

/**
 * RestaurantSlideCard
 *
 * Memoized card item for the horizontal restaurant slider.
 * Uses ImageWithFallback with memory-disk cache to prevent flashing during recycling.
 */
export const RestaurantSlideCard: React.FC<{
  restaurant: RestaurantItem;
  onPress?: (restaurant: RestaurantItem) => void;
}> = memo(({ restaurant, onPress }) => {
  const imageUrl =
    restaurant.image ||
    restaurant.coverImage ||
    "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=600&q=80";

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => onPress?.(restaurant)}
      className="w-64 bg-dark-card border border-dark-border rounded-3xl overflow-hidden mr-3"
    >
      <View className="h-36 w-full bg-dark-surface relative">
        <ImageWithFallback
          source={imageUrl}
          placeholderMode="horizontal"
          className="w-full h-full"
          contentFit="cover"
        />
        <View className="absolute top-2.5 right-2.5 bg-black/75 px-2 py-0.5 rounded-full flex-row items-center gap-1">
          <Text className="text-amber-400 text-xs">★</Text>
          <Text className="text-white text-xs font-bold">{restaurant.rating || "4.8"}</Text>
        </View>
      </View>

      <View className="p-3.5 gap-1">
        <Text className="text-white font-bold text-sm" numberOfLines={1}>
          {restaurant.name}
        </Text>
        <Text className="text-gray-400 text-xs" numberOfLines={1}>
          {restaurant.cuisine || restaurant.address || "Ẩm thực Việt Nam hiện đại"}
        </Text>
        <View className="flex-row items-center justify-between mt-2 pt-2 border-t border-dark-border/50">
          <Text className="text-gray-400 text-[11px]">🕒 {restaurant.deliveryTime || "20-30 phút"}</Text>
          <Text className="text-lime-400 text-[11px] font-semibold">Freeship</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
});

RestaurantSlideCard.displayName = "RestaurantSlideCard";

/**
 * RestaurantSlider
 *
 * High-performance horizontal FlashList slider for featured restaurants.
 */
export const RestaurantSlider: React.FC<{
  restaurants: RestaurantItem[];
  onSelectRestaurant?: (restaurant: RestaurantItem) => void;
}> = ({ restaurants, onSelectRestaurant }) => {
  const renderItem = useCallback(
    ({ item }: { item: RestaurantItem }) => (
      <RestaurantSlideCard
        restaurant={item}
        onPress={onSelectRestaurant}
      />
    ),
    [onSelectRestaurant]
  );

  return (
    <View className="my-3">
      <View className="flex-row justify-between items-center px-4 mb-3">
        <Text className="text-white font-extrabold text-base tracking-tight">Nhà Hàng Nổi Bật</Text>
        <TouchableOpacity activeOpacity={0.7}>
          <Text className="text-lime-400 text-xs font-semibold">Xem tất cả</Text>
        </TouchableOpacity>
      </View>

      <View style={{ height: 240 }}>
        <List<RestaurantItem>
          data={restaurants}
          keyExtractor={(item) => String(item.id)}
          estimatedItemSize={268}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16 }}
          renderItem={renderItem}
        />
      </View>
    </View>
  );
};

/**
 * DishCard
 *
 * Memoized card item for dishes.
 */
export const DishCard: React.FC<{
  dish: DishItem;
  formatVnd: (val: number) => string;
  onPress?: (dish: DishItem) => void;
}> = memo(({ dish, formatVnd, onPress }) => {
  const imageUrl = dish.image || dish.imageUrl;
  const description = dish.desc || dish.description;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => onPress?.(dish)}
      className="mx-4 mb-3 bg-dark-card border border-dark-border p-3 rounded-2xl flex-row gap-3 items-center"
    >
      <View className="w-20 h-20 rounded-xl overflow-hidden bg-dark-surface">
        <ImageWithFallback
          source={imageUrl}
          placeholderMode="food"
          className="w-full h-full"
          contentFit="cover"
        />
      </View>
      <View className="flex-1 gap-1">
        <Text className="text-white font-bold text-sm" numberOfLines={1}>
          {dish.name}
        </Text>
        {description ? (
          <Text className="text-gray-400 text-xs" numberOfLines={2}>
            {description}
          </Text>
        ) : null}
        <View className="flex-row items-center justify-between mt-1">
          <Text className="text-lime-400 font-extrabold text-sm">{formatVnd(dish.price)}</Text>
          <View className="w-7 h-7 rounded-full bg-lime-500 items-center justify-center">
            <Text className="text-black font-extrabold text-sm">+</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
});

DishCard.displayName = "DishCard";

export const DEFAULT_RECOMMENDED_DISHES: DishItem[] = [
  {
    id: "d1",
    name: "Phở Bò Wagyu Thố Đá Đặc Biệt",
    desc: "Nước dùng hầm 24 giờ, thăn bò Wagyu A5 mềm tan",
    price: 125000,
    image: "https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?auto=format&fit=crop&w=400&q=80",
  },
  {
    id: "d2",
    name: "Cơm Tấm Sườn Cốt Lết Mật Ong",
    desc: "Sườn cây nướng than hoa, chả trứng hấp, bì giòn",
    price: 68000,
    image: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80",
  },
  {
    id: "d3",
    name: "Trà Trái Cây Nhiệt Đới Kim Quất",
    desc: "Trà lài ủ lạnh, thơm tươi, hạt sen Huế",
    price: 45000,
    image: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=400&q=80",
  },
  {
    id: "d4",
    name: "Bánh Mì Chảo Bò Né Pate Cột Đèn",
    desc: "Thịt bò mềm ngấm sốt bơ tỏi, pate Hải Phòng béo ngậy ăn kèm bánh mì giòn",
    price: 55000,
    image: "https://images.unsplash.com/photo-1509722747041-616f39b57569?auto=format&fit=crop&w=400&q=80",
  },
  {
    id: "d5",
    name: "Bún Bò Huế Chả Cua Thịt Nạm Bắp",
    desc: "Nước dùng đậm đà mùi sả và mắm ruốc, bắp bò hoa và chả cua xứ Huế",
    price: 75000,
    image: "https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?auto=format&fit=crop&w=400&q=80",
  },
];

export const RecommendedList: React.FC<{ formatVnd: (val: number) => string }> = ({ formatVnd }) => {
  return (
    <View className="my-2">
      <Text className="px-4 text-white font-extrabold text-base mb-3 tracking-tight">
        Món Ngon Gợi Ý Hôm Nay
      </Text>
      <View>
        {DEFAULT_RECOMMENDED_DISHES.map((dish) => (
          <DishCard key={dish.id} dish={dish} formatVnd={formatVnd} />
        ))}
      </View>
    </View>
  );
};
