import React from "react";
import { View, Text, ScrollView, Image, TouchableOpacity } from "react-native";

export const RestaurantSlider: React.FC<{ restaurants: any[] }> = ({ restaurants }) => {
  return (
    <View className="my-3">
      <View className="flex-row justify-between items-center px-4 mb-3">
        <Text className="text-white font-extrabold text-base tracking-tight">Nhà Hàng Nổi Bật</Text>
        <TouchableOpacity>
          <Text className="text-lime-400 text-xs font-semibold">Xem tất cả</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="px-4 gap-3"
      >
        {restaurants.map((rest, index) => (
          <TouchableOpacity
            key={rest.id || index}
            activeOpacity={0.85}
            className="w-64 bg-dark-card border border-dark-border rounded-3xl overflow-hidden"
          >
            <View className="h-36 w-full bg-dark-surface relative">
              <Image
                source={{
                  uri:
                    rest.image ||
                    rest.coverImage ||
                    `https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=600&q=80`,
                }}
                className="w-full h-full"
                resizeMode="cover"
              />
              <View className="absolute top-2.5 right-2.5 bg-black/75 px-2 py-0.5 rounded-full flex-row items-center gap-1">
                <Text className="text-amber-400 text-xs">★</Text>
                <Text className="text-white text-xs font-bold">{rest.rating || "4.8"}</Text>
              </View>
            </View>

            <View className="p-3.5 gap-1">
              <Text className="text-white font-bold text-sm" numberOfLines={1}>
                {rest.name}
              </Text>
              <Text className="text-gray-400 text-xs" numberOfLines={1}>
                {rest.cuisine || rest.address || "Ẩm thực Việt Nam hiện đại"}
              </Text>
              <View className="flex-row items-center justify-between mt-2 pt-2 border-t border-dark-border/50">
                <Text className="text-gray-400 text-[11px]">🕒 {rest.deliveryTime || "20-30 phút"}</Text>
                <Text className="text-lime-400 text-[11px] font-semibold">Freeship</Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

export const RecommendedList: React.FC<{ formatVnd: (val: number) => string }> = ({ formatVnd }) => {
  const dishes = [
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
  ];

  return (
    <View className="px-4 my-2">
      <Text className="text-white font-extrabold text-base mb-3 tracking-tight">
        Món Ngon Gợi Ý Hôm Nay
      </Text>

      <View className="gap-3">
        {dishes.map((dish) => (
          <TouchableOpacity
            key={dish.id}
            activeOpacity={0.85}
            className="bg-dark-card border border-dark-border p-3 rounded-2xl flex-row gap-3 items-center"
          >
            <Image
              source={{ uri: dish.image }}
              className="w-20 h-20 rounded-xl bg-dark-surface"
              resizeMode="cover"
            />
            <View className="flex-1 gap-1">
              <Text className="text-white font-bold text-sm" numberOfLines={1}>
                {dish.name}
              </Text>
              <Text className="text-gray-400 text-xs" numberOfLines={2}>
                {dish.desc}
              </Text>
              <View className="flex-row items-center justify-between mt-1">
                <Text className="text-lime-400 font-extrabold text-sm">{formatVnd(dish.price)}</Text>
                <View className="w-7 h-7 rounded-full bg-lime-500 items-center justify-center">
                  <Text className="text-black font-extrabold text-sm">+</Text>
                </View>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};
