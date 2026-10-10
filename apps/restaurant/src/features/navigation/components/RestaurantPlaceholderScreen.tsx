import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Sparkles, ShoppingCart } from "@repo/ui";
import { RestaurantBottomNav } from "./RestaurantBottomNav";

export interface RestaurantPlaceholderScreenProps {
  title: string;
  subtitle: string;
  description: string;
  icon?: React.ReactNode;
}

export const RestaurantPlaceholderScreen: React.FC<RestaurantPlaceholderScreenProps> = ({
  title,
  subtitle,
  description,
  icon,
}) => {
  const router = useRouter();

  return (
    <SafeAreaView className="flex-1 bg-[#F7F7F7]" edges={["top"]}>
      {/* Header */}
      <View className="px-5 pt-3 pb-2 bg-[#F7F7F7] flex-row items-center justify-between">
        <View>
          <Text className="text-2xl font-anton font-bold text-gray-900 uppercase tracking-tight">
            {title}
          </Text>
          <Text className="text-xs text-gray-400 font-semibold mt-0.5">
            {subtitle}
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => router.replace("/orders")}
          className="px-3.5 py-2 rounded-2xl bg-[#1A1A1A] flex-row items-center gap-1.5 shadow-sm"
        >
          <ShoppingCart size={15} color="#FFFFFF" strokeWidth={2.5} />
          <Text className="text-white font-bold text-xs">
            Đơn hàng
          </Text>
        </TouchableOpacity>
      </View>

      <View className="flex-1 items-center justify-center p-6 -mt-12">
        <View
          style={{
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.08,
            shadowRadius: 16,
            elevation: 4,
          }}
          className="w-20 h-20 rounded-[28px] bg-white border border-gray-100 items-center justify-center mb-5"
        >
          {icon || <Sparkles size={36} color="#84CC16" />}
        </View>

        <View
          style={{ backgroundColor: "rgba(250, 204, 21, 0.2)" }}
          className="flex-row items-center gap-1.5 px-3.5 py-1.5 rounded-full mb-3"
        >
          <Sparkles size={13} color="#CA8A04" />
          <Text className="text-yellow-700 font-black text-xs uppercase tracking-wider">
            Tính năng đang phát triển
          </Text>
        </View>

        <Text className="text-gray-900 font-black text-xl text-center mb-2 tracking-tight">
          {title}
        </Text>

        <Text className="text-gray-400 text-sm text-center leading-relaxed max-w-[300px] mb-6">
          {description}
        </Text>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => router.replace("/orders")}
          style={{
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.2,
            shadowRadius: 10,
            elevation: 6,
          }}
          className="px-6 py-3.5 rounded-full bg-black flex-row items-center gap-2"
        >
          <ShoppingCart size={18} color="#FFFFFF" strokeWidth={2.5} />
          <Text className="text-white font-black text-sm">
            Về trang Quản lý đơn hàng
          </Text>
        </TouchableOpacity>
      </View>

      {/* Floating Bottom Nav */}
      <RestaurantBottomNav />
    </SafeAreaView>
  );
};

export default RestaurantPlaceholderScreen;
