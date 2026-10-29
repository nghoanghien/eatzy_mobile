import React, { useMemo, useCallback } from "react";
import { View, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { RestaurantCardShimmer, List } from "@repo/ui";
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
