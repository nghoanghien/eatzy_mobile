import React, { useCallback, useMemo, useRef } from "react";
import { Text, View } from "react-native";
import Animated, { runOnJS, useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PullToRefresh } from "@/components/ui/PullToRefresh";
import { Reveal, RevealScrollContext } from "@/components/ui/Reveal";
import { useUIStore } from "@/store/uiStore";
import type { RestaurantWithMenu } from "../hooks/useSearch";
import { MotiView } from "@repo/ui";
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
  /** Space between the status bar and the title (web `pt-*`). */
  topSpace?: number;
  refreshTexts?: { pullText: string; releaseText: string; refreshingText: string };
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
  refreshTexts,
  topSpace = 96,
}: MagazineFeedProps) {
  const insets = useSafeAreaInsets();
  const setHeaderVisible = useUIStore((s) => s.setHeaderVisible);
  const setBottomNavVisible = useUIStore((s) => s.setBottomNavVisible);
  const scrollY = useSharedValue(0);
  const frame = useRef<View>(null);
  const revealContext = useMemo(() => ({ scrollY, frame }), [scrollY]);
  const lastY = useSharedValue(0);
  const isBarVisible = useSharedValue(true);

  const setBarsVisible = useCallback(
    (visible: boolean) => {
      setHeaderVisible(visible);
      setBottomNavVisible(visible);
    },
    [setHeaderVisible, setBottomNavVisible],
  );

  const handleScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      const y = e.contentOffset.y;
      scrollY.value = y;
      if (Math.abs(y - lastY.value) < 6) return;
      const visible = !(y > lastY.value && y > HIDE_THRESHOLD);
      lastY.value = y;
      if (visible === isBarVisible.value) return;
      isBarVisible.value = visible;
      runOnJS(setBarsVisible)(visible);
    },
    onEndDrag: (e) => {
      // Pulling well past the top while already at the top → go back (web: wheel up at scrollTop 0)
      if (onOverscrollTop && e.contentOffset.y < -90) runOnJS(onOverscrollTop)();
    },
  });

  return (
    <RevealScrollContext.Provider value={revealContext}>
      <View ref={frame} collapsable={false} className="flex-1">
        <Animated.FlatList
          data={isLoading ? [] : results}
          keyExtractor={(item) => String(item.restaurant.id)}
          renderItem={({ item }) => <MagazineItem item={item} />}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          onEndReachedThreshold={0.6}
          onEndReached={() => {
            if (hasMore && !isLoadingMore && !isLoading) onLoadMore?.();
          }}
          refreshControl={
            onRefresh ? <PullToRefresh onRefresh={onRefresh} disabled={isLoading} {...refreshTexts} /> : undefined
          }
          contentContainerStyle={{ paddingTop: insets.top + topSpace, paddingBottom: 140, paddingHorizontal: 12 }}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={<View>{header}</View>}
          ListEmptyComponent={
            isLoading ? (
              <MotiView from={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ type: "timing", duration: 300 }}>
                <MagazineShimmer />
                <MagazineShimmer />
              </MotiView>
            ) : (
              <View className="py-2">{empty}</View>
            )
          }
          ListFooterComponent={
            isLoadingMore ? (
              <Reveal y={10} duration={300} className="py-4">
                <MagazineShimmer />
              </Reveal>
            ) : !hasMore && results.length > 0 ? (
              <View className="items-center py-12">
                <View className="px-6 py-3 bg-gray-100 rounded-full">
                  <Text className="text-sm text-gray-500">{endMessage}</Text>
                </View>
              </View>
            ) : null
          }
          style={{ backgroundColor: "#F7F7F7" }}
        />
      </View>
    </RevealScrollContext.Provider>
  );
}
