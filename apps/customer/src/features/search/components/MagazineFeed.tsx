import React, { useCallback, useRef } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useUIStore } from "@/store/uiStore";
import type { RestaurantWithMenu } from "../hooks/useSearch";
import { MagazineItem, MagazineShimmer } from "./layouts";

interface MagazineFeedProps {
  results: RestaurantWithMenu[];
  /** Editorial title block rendered above the first restaurant. */
  header: React.ReactNode;
  /** Shown when not loading and `results` is empty. */
  empty: React.ReactNode;
  isLoading?: boolean;
  hasMore?: boolean;
  isLoadingMore?: boolean;
  onLoadMore?: () => void;
  onRefresh?: () => Promise<void>;
  endMessage?: string;
  totalResults?: number;
  /** Fired when the user pulls beyond the top (used by Recommended to return Home). */
  onOverscrollTop?: () => void;
}

const HIDE_THRESHOLD = 100;

/**
 * Vertical editorial feed with infinite scroll + pull to refresh. Hides the global header and
 * bottom nav when scrolling down (web `useScrollVisibility`) and brings them back on scroll up.
 */
export default function MagazineFeed({
  results,
  header,
  empty,
  isLoading = false,
  hasMore = false,
  isLoadingMore = false,
  onLoadMore,
  onRefresh,
  endMessage = "You've seen all results",
  onOverscrollTop,
}: MagazineFeedProps) {
  const insets = useSafeAreaInsets();
  const setHeaderVisible = useUIStore((s) => s.setHeaderVisible);
  const setBottomNavVisible = useUIStore((s) => s.setBottomNavVisible);
  const lastY = useRef(0);
  const [refreshing, setRefreshing] = React.useState(false);

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = e.nativeEvent.contentOffset.y;
      const goingDown = y > lastY.current;
      if (Math.abs(y - lastY.current) < 6) return;
      const visible = !(goingDown && y > HIDE_THRESHOLD);
      setHeaderVisible(visible);
      setBottomNavVisible(visible);
      lastY.current = y;
    },
    [setHeaderVisible, setBottomNavVisible]
  );

  const handleRefresh = useCallback(async () => {
    if (!onRefresh) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  }, [onRefresh]);

  return (
    <FlatList
      data={isLoading ? [] : results}
      keyExtractor={(item) => String(item.restaurant.id)}
      renderItem={({ item }) => <MagazineItem item={item} />}
      onScroll={handleScroll}
      scrollEventThrottle={16}
      onEndReachedThreshold={0.6}
      onEndReached={() => {
        if (hasMore && !isLoadingMore && !isLoading) onLoadMore?.();
      }}
      onScrollEndDrag={(e) => {
        // Pulling well past the top while already at the top → go back (web: wheel up at scrollTop 0)
        if (onOverscrollTop && e.nativeEvent.contentOffset.y < -90) onOverscrollTop();
      }}
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#78C841" progressViewOffset={insets.top + 40} />
        ) : undefined
      }
      contentContainerStyle={{ paddingTop: insets.top + 72, paddingBottom: 140, paddingHorizontal: 12 }}
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={<View>{header}</View>}
      ListEmptyComponent={
        isLoading ? (
          <View>
            <MagazineShimmer />
            <MagazineShimmer />
          </View>
        ) : (
          <View className="py-2">{empty}</View>
        )
      }
      ListFooterComponent={
        isLoadingMore ? (
          <View className="py-6 items-center">
            <ActivityIndicator color="#78C841" />
          </View>
        ) : !hasMore && results.length > 0 ? (
          <Text className="text-center text-gray-400 text-xs font-medium py-8">{endMessage}</Text>
        ) : null
      }
      style={{ backgroundColor: "#F7F7F7" }}
    />
  );
}
