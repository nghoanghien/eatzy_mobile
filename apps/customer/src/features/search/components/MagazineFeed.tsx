import React, { useEffect, useMemo, useRef } from "react";
import { FlatList, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  PullToRefresh,
  REVEAL_NEEDS_LIST,
  Reveal,
  RevealScrollContext,
  useIdleReady,
  useIsTablet,
  usePageSide,
} from "@repo/app-ui";
import { useUIStore } from "@/store/uiStore";
import type { RestaurantWithMenu } from "../hooks/useSearch";
import { MotiView } from "@repo/ui";
import { MagazineItem, MagazineShimmer } from "./layouts";
import { FEED_SIDE, FEED_WIDTH } from "./layouts/wide/parts";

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
  /** `false` while the page is kept ready out of sight; it then goes back to its first look. */
  isShown?: boolean;
  /** Space between the status bar and the title (web `pt-*`). */
  topSpace?: number;
  refreshTexts?: { pullText: string; releaseText: string; refreshingText: string };
}

const HIDE_THRESHOLD = 100;
/** The page slides in for 600 ms. The restaurants are heavy: building them first held the slide back by seconds. */
const ENTER_MS = 650;

const renderItem = ({ item }: { item: RestaurantWithMenu }) => <MagazineItem item={item} />;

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
  isShown = true,
}: MagazineFeedProps) {
  const insets = useSafeAreaInsets();
  const isTablet = useIsTablet();
  const side = usePageSide(FEED_WIDTH, isTablet ? FEED_SIDE : undefined);
  const hasEntered = useIdleReady(ENTER_MS, isShown);
  const isWaiting = isLoading || !hasEntered;
  const setHeaderVisible = useUIStore((s) => s.setHeaderVisible);
  const setBottomNavVisible = useUIStore((s) => s.setBottomNavVisible);
  const scrollY = useSharedValue(0);
  const frame = useRef<View>(null);
  const revealContext = useMemo(() => ({ scrollY, frame }), [scrollY]);
  const lastY = useRef(0);
  const isBarVisible = useRef(true);

  const list = useRef<FlatList<RestaurantWithMenu>>(null);
  const isReset = !isShown && !hasEntered;
  useEffect(() => {
    if (!isReset) return;
    list.current?.scrollToOffset({ offset: 0, animated: false });
    isBarVisible.current = true;
  }, [isReset]);

  // Not a handler of Reanimated: that holds up every frame of the list, while nothing here has to be ready within one
  const handleScroll = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { y } = nativeEvent.contentOffset;
    if (REVEAL_NEEDS_LIST) scrollY.value = y;
    if (Math.abs(y - lastY.current) < 6) return;
    const isVisible = !(y > lastY.current && y > HIDE_THRESHOLD);
    lastY.current = y;
    if (isVisible === isBarVisible.current) return;
    isBarVisible.current = isVisible;
    setHeaderVisible(isVisible);
    setBottomNavVisible(isVisible);
  };
  const handleEndDrag = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
    // Pulling well past the top while already at the top → go back (web: wheel up at scrollTop 0)
    if (nativeEvent.contentOffset.y < -90) onOverscrollTop?.();
  };

  return (
    <RevealScrollContext.Provider value={revealContext}>
      <View ref={frame} collapsable={false} className="flex-1">
        <FlatList
          ref={list}
          data={isWaiting ? [] : results}
          keyExtractor={(item) => String(item.restaurant.id)}
          renderItem={renderItem}
          initialNumToRender={1}
          maxToRenderPerBatch={1}
          // Far enough ahead for the next restaurants to be there before they come into sight
          windowSize={isTablet ? 7 : 5}
          onScroll={handleScroll}
          onScrollEndDrag={handleEndDrag}
          scrollEventThrottle={16}
          onEndReachedThreshold={0.6}
          onEndReached={() => {
            if (hasMore && !isLoadingMore && !isWaiting) onLoadMore?.();
          }}
          refreshControl={
            onRefresh ? <PullToRefresh onRefresh={onRefresh} disabled={isWaiting} {...refreshTexts} /> : undefined
          }
          contentContainerStyle={{ paddingTop: insets.top + topSpace, paddingBottom: 140, paddingHorizontal: side }}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={<View>{header}</View>}
          ListEmptyComponent={
            isWaiting ? (
              <MotiView from={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ type: "timing", duration: 300 }}>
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
            ) : !hasMore && !isWaiting && results.length > 0 ? (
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
