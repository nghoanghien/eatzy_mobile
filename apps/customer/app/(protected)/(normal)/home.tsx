import React, { useMemo, useCallback } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { RestaurantCardShimmer, List, MessageSquare } from "@repo/ui";
import {
  HomeHeader,
  CategoryScroller,
  RestaurantSlider,
  useHomePage,
} from "../../src/features/home";
import { LocationBanner } from "../../src/features/home/components/CategoryScroller";
import {
  DishCard,
  DEFAULT_RECOMMENDED_DISHES,
  type DishItem,
} from "../../src/features/home/components/RestaurantSlider";

export default function CustomerHomeRoute() {
  const router = useRouter();
  const {
    user,
    logout,
    address,
    selectedCategory,
    setSelectedCategory,
    featuredRestaurants,
    isLoading,
    refetch,
    formatVnd,
  } = useHomePage();

  // Memoized renderItem for recommended dishes
  const renderDishItem = useCallback(
    ({ item }: { item: DishItem }) => (
      <DishCard dish={item} formatVnd={formatVnd} />
    ),
    [formatVnd]
  );

  // Structured ListHeaderComponent consolidating all top widgets
  const renderHeader = useMemo(
    () => (
      <View>
        <LocationBanner address={address} />

        {/* Active Order Chat Banner */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() =>
            router.push({
              pathname: "/(protected)/chat",
              params: { orderId: "1003", partnerName: "Tài xế Lê Hoàng Phúc" },
            })
          }
          className="mx-4 my-2 p-3 bg-lime-500/15 border border-lime-500/40 rounded-2xl flex-row items-center justify-between"
        >
          <View className="flex-row items-center gap-2.5">
            <View className="w-8 h-8 rounded-full bg-lime-500 items-center justify-center">
              <MessageSquare size={16} color="#000000" />
            </View>
            <View>
              <Text className="text-white text-xs font-bold">Đơn hàng #1003 đang giao</Text>
              <Text className="text-gray-400 text-[11px]">Chat với tài xế Lê Hoàng Phúc</Text>
            </View>
          </View>
          <Text className="text-lime-400 text-xs font-bold">Nhắn tin »</Text>
        </TouchableOpacity>

        <CategoryScroller
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
        />

        {isLoading ? (
          <RestaurantCardShimmer />
        ) : (
          <RestaurantSlider restaurants={featuredRestaurants} />
        )}

        <Text className="px-4 text-white font-extrabold text-base mt-2 mb-3 tracking-tight">
          Món Ngon Gợi Ý Hôm Nay
        </Text>
      </View>
    ),
    [
      address,
      selectedCategory,
      setSelectedCategory,
      isLoading,
      featuredRestaurants,
    ]
  );

  return (
    <SafeAreaView className="flex-1 bg-dark" edges={["top"]}>
      <HomeHeader user={user} onLogout={logout} />

      <List<DishItem>
        data={DEFAULT_RECOMMENDED_DISHES}
        keyExtractor={(item) => String(item.id)}
        estimatedItemSize={104}
        renderItem={renderDishItem}
        ListHeaderComponent={renderHeader}
        showsVerticalScrollIndicator={false}
        bottomSpacing={32}
        onRefresh={refetch}
        refreshing={isLoading}
      />
    </SafeAreaView>
  );
}
