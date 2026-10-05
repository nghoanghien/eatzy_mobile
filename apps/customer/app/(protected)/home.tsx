import React from "react";
import { ScrollView, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { RestaurantCardShimmer } from "@repo/ui";
import {
  HomeHeader,
  CategoryScroller,
  RestaurantSlider,
  useHomePage,
} from "../../src/features/home";
import { LocationBanner } from "../../src/features/home/components/CategoryScroller";
import { RecommendedList } from "../../src/features/home/components/RestaurantSlider";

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

  return (
    <SafeAreaView className="flex-1 bg-dark" edges={["top"]}>
      <HomeHeader user={user} onLogout={logout} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="pb-12"
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={refetch}
            tintColor="#84CC16"
            colors={["#84CC16"]}
          />
        }
      >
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

        <RecommendedList formatVnd={formatVnd} />
      </ScrollView>
    </SafeAreaView>
  );
}
