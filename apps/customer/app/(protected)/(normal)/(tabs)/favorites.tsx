import React, { useCallback, useMemo, useRef, useState } from "react";
import { Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { FlatList } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { FavoriteResponse, Restaurant, RestaurantStatus } from "@repo/types";
import { CheckCircle2, Compass, Heart, Store, useLoading } from "@repo/ui";
import { PageTitle } from "@/components/ui/PageTitle";
import { RestaurantCardShimmer } from "@/components/shimmer";
import { PullToRefresh, SearchField, StickyBar, EmptyState, useIsTablet } from "@repo/app-ui";
import FavoriteRestaurantCard from "@/features/favorites/components/FavoriteRestaurantCard";
import { useFavorites } from "@/features/favorites/hooks/useFavorites";
import { useUIStore } from "@/store/uiStore";
import { useGoBack } from "@/hooks/useGoBack";
import { useGoHome } from "@/hooks/useGoHome";
import { useFavoriteGrid, useHeaderSpace } from "@/shared/tablet";

/** The title is row 0. */
const STICKY_TOOLBAR = [1];

function FavoritesPage() {
  const router = useRouter();
  const goBack = useGoBack();
  const goHome = useGoHome();
  const insets = useSafeAreaInsets();
  const isTablet = useIsTablet();
  const headerSpace = useHeaderSpace();
  const { columns, gap, side, cardWidth } = useFavoriteGrid();
  const { hide } = useLoading();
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

  // The same functions each time, or every card would be drawn again
  const latest = useRef(toggleFavorite);
  latest.current = toggleFavorite;
  const open = useCallback(
    (restaurant: Restaurant) => router.push(`/restaurants/${restaurant.slug || restaurant.id}`),
    [router],
  );
  const remove = useCallback(
    (restaurant: Restaurant) => void latest.current(Number(restaurant.id), restaurant.name),
    [],
  );

  const title = <PageTitle title="Favorites Restaurant" subtitle="Your saved restaurants" onBack={goBack} />;

  const toolbar = (
    <StickyBar
      className={`flex-row items-center justify-between gap-6 py-4 ${isTablet ? "mb-4" : "mb-2"}`}
      style={{ paddingHorizontal: side }}
    >
      <View className="flex-1 max-w-[512px]">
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
      </View>
      {isTablet && !isLoading ? (
        <Text className="text-xs font-black uppercase tracking-[2.4px] text-gray-400">
          {filtered.length} saved {filtered.length === 1 ? "venue" : "venues"}
        </Text>
      ) : null}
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
    const lines: Restaurant[][] = [];
    for (let i = 0; i < filtered.length; i += columns) lines.push(filtered.slice(i, i + columns));
    return ["toolbar", ...lines];
  }, [columns, isLoading, filtered]);

  return (
    <View className="flex-1 bg-[#F7F7F7]" style={{ paddingTop: insets.top + headerSpace }}>
      <FlatList
        data={rows}
        keyExtractor={(row) => (typeof row === "string" ? row : String(row[0]?.id))}
        stickyHeaderIndices={STICKY_TOOLBAR}
        // A few at a time: more of them at once hold up a list that is on the move
        initialNumToRender={5}
        maxToRenderPerBatch={2}
        windowSize={11}
        renderItem={({ item }) => {
          if (item === "toolbar") return toolbar;
          if (item === "empty") return <View style={{ paddingHorizontal: side }}>{empty}</View>;
          return (
            <View className="flex-row" style={{ gap, paddingHorizontal: side, paddingBottom: gap }}>
              {item.map((restaurant) => (
                // The same width for a lone last card
                <View key={restaurant.id} style={{ width: cardWidth }}>
                  <FavoriteRestaurantCard
                    restaurant={restaurant}
                    onPress={open}
                    onRemove={remove}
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
