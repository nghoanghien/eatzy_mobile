import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { FlatList } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { FavoriteResponse, Restaurant, RestaurantStatus } from "@repo/types";
import { ArrowLeft, CheckCircle2, Compass, Heart, RestaurantCardShimmer, Search, Store, X, useLoading } from "@repo/ui";
import { EmptyState } from "@/components/ui/EmptyState";
import FavoriteRestaurantCard from "@/features/favorites/components/FavoriteRestaurantCard";
import { useFavorites } from "@/features/favorites/hooks/useFavorites";
import { useUIStore } from "@/store/uiStore";

export default function FavoritesPage() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const { hide, show } = useLoading();
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const { favorites, isLoading, toggleFavorite, isRestaurantMutating, refresh } = useFavorites();
  const setBottomNavVisible = useUIStore((s) => s.setBottomNavVisible);
  const lastY = useRef(0);

  useEffect(() => {
    hide();
  }, [hide]);

  // Hide the floating nav while scrolling down, show it again on scroll up
  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = e.nativeEvent.contentOffset.y;
      setBottomNavVisible(!(y > lastY.current && y > 20));
      lastY.current = y;
    },
    [setBottomNavVisible]
  );

  const restaurants = useMemo<Restaurant[]>(
    () =>
      favorites.map(
        (f: FavoriteResponse): Restaurant => ({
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
        })
      ),
    [favorites]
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

  const header = (
    <View>
      <View className="flex-row items-center gap-4 py-3 pb-0">
        <Pressable
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full bg-white border border-gray-100 items-center justify-center active:scale-90"
        >
          <ArrowLeft size={20} color="#374151" />
        </Pressable>
        <View className="flex-1">
          <Text className="text-[32px] font-bold text-[#1A1A1A] font-anton" style={{ lineHeight: 36, letterSpacing: -0.3 }}>
            FAVORITES RESTAURANT
          </Text>
          <Text className="text-sm font-medium text-gray-500 mt-1">Your saved restaurants</Text>
        </View>
      </View>

      <View className="py-4 mb-2 bg-[#F7F7F7]">
        <View className="relative justify-center">
          <View className="absolute left-5 flex-row items-center gap-3 z-10">
            <Search size={20} color="#9CA3AF" />
            <View className="w-px h-4 bg-gray-200" />
          </View>
          <TextInput
            value={input}
            onChangeText={setInput}
            onSubmitEditing={() => setQuery(input)}
            returnKeyType="search"
            placeholder="Search favourite restaurants..."
            placeholderTextColor="#D1D5DB"
            numberOfLines={1}
            className="h-16 bg-slate-50 border-2 border-white rounded-3xl pl-14 pr-12 text-lg font-bold font-anton text-gray-900"
            style={{ boxShadow: "inset 0 0 20px rgba(0,0,0,0.09)" }}
          />
          {input ? (
            <Pressable
              onPress={() => {
                setInput("");
                setQuery("");
              }}
              className="absolute right-4 w-8 h-8 rounded-xl bg-gray-200 items-center justify-center"
            >
              <X size={16} color="#4B5563" />
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <FlatList
        data={isLoading ? [] : filtered}
        keyExtractor={(r) => String(r.id)}
        numColumns={2}
        columnWrapperStyle={{ gap: 8 }}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        renderItem={({ item }) => (
          // Half of the row (12px side padding, 8px gap), also for a lone last card
          <View style={{ width: (screenWidth - 24 - 8) / 2 }}>
            <FavoriteRestaurantCard
              restaurant={item}
              onPress={() => handleOpen(item)}
              onRemove={() => void toggleFavorite(Number(item.id), item.name)}
              isLoading={isRestaurantMutating(Number(item.id))}
            />
          </View>
        )}
        ListHeaderComponent={header}
        ListEmptyComponent={
          isLoading ? (
            <View className="flex-row flex-wrap gap-2">
              <RestaurantCardShimmer />
              <RestaurantCardShimmer />
            </View>
          ) : restaurants.length === 0 ? (
            <EmptyState
              icon={Heart}
              title="No favorites yet"
              description="Start adding restaurants to your favorites by clicking the heart icon"
              buttonText="Explore Restaurants"
              buttonIcon={Compass}
              onButtonPress={() => router.push({ pathname: "/home", params: { recommend: "true" } })}
              className="py-20"
            />
          ) : (
            <EmptyState icon={Store} title="No matches found" description="Try searching with different keywords" className="py-20" />
          )
        }
        ListFooterComponent={
          !isLoading && filtered.length >= 5 ? (
            <View className="py-12 flex-row items-center justify-center gap-4 opacity-30">
              <View className="h-px bg-gray-400 w-24" />
              <View className="items-center gap-2">
                <CheckCircle2 size={16} color="#9CA3AF" />
                <Text className="text-[14px] font-bold text-gray-400 uppercase font-anton tracking-wider">End of list</Text>
              </View>
              <View className="h-px bg-gray-400 w-24" />
            </View>
          ) : null
        }
        onScroll={handleScroll}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await refresh();
              setRefreshing(false);
            }}
            tintColor="#78C841"
            progressViewOffset={insets.top}
          />
        }
        contentContainerStyle={{ paddingHorizontal: 12, paddingTop: insets.top + 8, paddingBottom: 140 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      />
    </View>
  );
}
