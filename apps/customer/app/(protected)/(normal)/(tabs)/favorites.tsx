import React, { useCallback, useMemo, useRef, useState } from "react";
import { Text, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { FlatList } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { FavoriteResponse, Restaurant, RestaurantStatus } from "@repo/types";
import { ArrowLeft, CheckCircle2, Compass, Heart, Store, useLoading, Pressable } from "@repo/ui";
import { RestaurantCardShimmer } from "@/components/shimmer";
import { PullToRefresh } from "@/components/ui/PullToRefresh";
import { SearchField } from "@/components/ui/SearchField";
import { StickyBar } from "@/components/ui/StickyBar";
import { EmptyState } from "@/components/ui/EmptyState";
import FavoriteRestaurantCard from "@/features/favorites/components/FavoriteRestaurantCard";
import { useFavorites } from "@/features/favorites/hooks/useFavorites";
import { useUIStore } from "@/store/uiStore";
import { useGoBack } from "@/hooks/useGoBack";
import { useGoHome } from "@/hooks/useGoHome";

/** The title is row 0. */
const STICKY_TOOLBAR = [1];

function FavoritesPage() {
  const router = useRouter();
  const goBack = useGoBack();
  const goHome = useGoHome();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const { hide, show } = useLoading();
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const { favorites, isLoading, toggleFavorite, isRestaurantMutating, refresh } = useFavorites();
  const setBottomNavVisible = useUIStore((s) => s.setBottomNavVisible);
  const lastY = useRef(0);

  useFocusEffect(useCallback(() => hide(), [hide]));

  // Hide the floating nav while scrolling down, show it again on scroll up
  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = e.nativeEvent.contentOffset.y;
      setBottomNavVisible(!(y > lastY.current && y > 20));
      lastY.current = y;
    },
    [setBottomNavVisible],
  );

  const restaurants = useMemo<Restaurant[]>(
    () =>
      favorites.map((f: FavoriteResponse): Restaurant => ({
        id: f.restaurant.id,
        name: f.restaurant.name,
        address: f.restaurant.address,
        description: f.restaurant.description,
        rating: f.restaurant.averageRating,
        averageRating: f.restaurant.averageRating,
        slug: f.restaurant.slug,
        imageUrl: f.restaurant.imageUrl,
        status: (f.restaurant.status as RestaurantStatus) || "OPEN",
        categories: f.restaurant.restaurantTypes?.map((t) => ({ id: String(t.id), name: t.name })) || [],
      })),
    [favorites],
  );

  // Search + closed restaurants sink to the end
  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    const result = query
      ? restaurants.filter((r) => r.name.toLowerCase().includes(q) || r.description?.toLowerCase().includes(q))
      : restaurants;
    return [...result].sort((a, b) => {
      const aClosed = a.status !== "OPEN";
      const bClosed = b.status !== "OPEN";
      if (aClosed === bClosed) return 0;
      return aClosed ? 1 : -1;
    });
  }, [restaurants, query]);

  const handleOpen = (restaurant: Restaurant) => {
    show("Loading restaurant info...");
    router.push(`/restaurants/${restaurant.slug || restaurant.id}`);
  };

  const title = (
    <View className="flex-row items-center gap-4 pt-3 px-3">
      <Pressable
        onPress={goBack}
        className="w-10 h-10 rounded-full bg-white border border-gray-100 items-center justify-center active:scale-90"
      >
        <ArrowLeft size={20} color="#374151" />
      </Pressable>
      <View className="flex-1">
        <Text
          className="text-[32px] font-bold text-[#1A1A1A] font-anton"
          style={{ lineHeight: 36, letterSpacing: -0.3 }}
        >
          FAVORITES RESTAURANT
        </Text>
        <Text className="text-sm font-medium text-gray-500 mt-1">Your saved restaurants</Text>
      </View>
    </View>
  );

  const toolbar = (
    <StickyBar className="py-4 px-3 mb-2">
      <SearchField
        value={input}
        onChangeText={setInput}
        onSubmit={() => setQuery(input)}
        onClear={() => {
          setInput("");
          setQuery("");
        }}
        placeholder="Search favourite restaurants..."
        hasDivider
      />
    </StickyBar>
  );

  const empty = isLoading ? (
    <RestaurantCardShimmer />
  ) : restaurants.length === 0 ? (
    <EmptyState
      icon={Heart}
      title="No favorites yet"
      description="Start adding restaurants to your favorites by clicking the heart icon"
      buttonText="Explore Restaurants"
      buttonIcon={Compass}
      onButtonPress={() => goHome({ recommend: "true" })}
      className="py-20"
    />
  ) : (
    <EmptyState
      icon={Store}
      title="No matches found"
      description="Try searching with different keywords"
      className="py-20"
    />
  );

  // The toolbar is a row of its own, so that it can stick to the top once the title has scrolled away
  const rows = useMemo<("toolbar" | "empty" | Restaurant[])[]>(() => {
    if (isLoading || filtered.length === 0) return ["toolbar", "empty"];
    const pairs: Restaurant[][] = [];
    for (let i = 0; i < filtered.length; i += 2) pairs.push(filtered.slice(i, i + 2));
    return ["toolbar", ...pairs];
  }, [isLoading, filtered]);

  return (
    <View className="flex-1 bg-[#F7F7F7]" style={{ paddingTop: insets.top }}>
      <FlatList
        data={rows}
        keyExtractor={(row) => (typeof row === "string" ? row : String(row[0]?.id))}
        stickyHeaderIndices={STICKY_TOOLBAR}
        renderItem={({ item }) => {
          if (item === "toolbar") return toolbar;
          if (item === "empty") return <View className="px-3">{empty}</View>;
          return (
            <View className="flex-row gap-2 px-3 pb-2">
              {item.map((restaurant) => (
                // Half of the row (12px side padding, 8px gap), also for a lone last card
                <View key={restaurant.id} style={{ width: (screenWidth - 24 - 8) / 2 }}>
                  <FavoriteRestaurantCard
                    restaurant={restaurant}
                    onPress={() => handleOpen(restaurant)}
                    onRemove={() => void toggleFavorite(Number(restaurant.id), restaurant.name)}
                    isLoading={isRestaurantMutating(Number(restaurant.id))}
                  />
                </View>
              ))}
            </View>
          );
        }}
        ListHeaderComponent={title}
        ListFooterComponent={
          !isLoading && filtered.length >= 5 ? (
            <View className="py-12 flex-row items-center justify-center gap-4 opacity-30">
              <View className="h-px bg-gray-400 w-24" />
              <View className="items-center gap-2">
                <CheckCircle2 size={16} color="#9CA3AF" />
                <Text className="text-[14px] font-bold text-gray-400 uppercase font-anton tracking-wider">
                  End of list
                </Text>
              </View>
              <View className="h-px bg-gray-400 w-24" />
            </View>
          ) : null
        }
        onScroll={handleScroll}
        scrollEventThrottle={16}
        refreshControl={
          <PullToRefresh
            onRefresh={refresh}
            pullText="Pull to refresh favorites"
            releaseText="Release to refresh"
            refreshingText="Updating..."
          />
        }
        contentContainerStyle={{ paddingBottom: 140 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      />
    </View>
  );
}

export default React.memo(FavoritesPage);
