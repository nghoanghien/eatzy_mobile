import React, { forwardRef, memo, useCallback, useImperativeHandle, useMemo, useRef, useState } from "react";
import { FlatList, ScrollView, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Restaurant, ReviewDisplayItem } from "@repo/types";
import {
  AlertCircle,
  AnimatePresence,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChefHat,
  ChevronDown,
  Clock,
  ImageWithFallback,
  type LucideIcon,
  MessageSquare,
  MotiView,
  Overlay,
  Search,
  Sparkles,
  Star,
  Pressable,
  TrendingDown,
  TrendingUp,
  useOverlayState,
} from "@repo/ui";
import {
  EmptyState,
  OnSheetAway,
  PullToRefresh,
  SearchField,
  SheetPanel,
  StickyBar,
  useIdleReady,
  useIsTablet,
} from "@repo/app-ui";
import { ReviewItemShimmer } from "@/components/shimmer";
import { useRestaurantReviews } from "../hooks/useRestaurantReviews";

export interface ReviewsHandle {
  open: () => void;
}

const SORT_OPTIONS: { value: string; label: string; icon: LucideIcon }[] = [
  { value: "relevant", label: "Most Relevant", icon: Sparkles },
  { value: "recent", label: "Most Recent", icon: Clock },
  { value: "highest", label: "Highest Rated", icon: TrendingUp },
  { value: "lowest", label: "Lowest Rated", icon: TrendingDown },
];

const RATINGS = [null, 5, 4, 3, 2, 1] as const;
const STICKY_TITLE = [0];
const MENU_SHADOW = { boxShadow: "0 20px 50px -12px rgba(0,0,0,0.25)", transformOrigin: "top right" } as const;

function ReviewCard({ review, isLast }: { review: ReviewDisplayItem; isLast: boolean }) {
  return (
    <MotiView
      from={{ opacity: 0, translateY: 10 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: "timing", duration: 300 }}
      className={`mx-6 mb-6 pb-4 gap-2 ${isLast ? "" : "border-b border-gray-200/90"}`}
    >
      <View className="flex-row items-start gap-3">
        <View className="w-10 h-10 rounded-full overflow-hidden bg-gray-100">
          <ImageWithFallback
            src={review.authorAvatar}
            placeholderMode="avatar"
            containerClassName="w-full h-full"
            className="w-full h-full"
            contentFit="cover"
          />
        </View>
        <View className="flex-1 min-w-0">
          <Text className="font-bold text-[#1A1A1A] text-sm leading-[18px] tracking-tight">{review.authorName}</Text>
          <Text className="text-xs text-gray-500 font-medium mt-0.5">Eatzy Customer</Text>
        </View>
      </View>

      <View className="flex-row items-center gap-2">
        <View className="flex-row gap-0.5">
          {[0, 1, 2, 3, 4].map((i) => {
            const isOn = i < review.rating;
            return (
              <Star key={i} size={12} color={isOn ? "#78C841" : "#E5E7EB"} fill={isOn ? "#78C841" : "transparent"} />
            );
          })}
        </View>
        <Text className="text-xs text-gray-300">·</Text>
        <Text className="text-xs text-gray-400 font-medium tracking-tight">{review.date}</Text>
      </View>

      <Text className="text-[#1A1A1A] text-[15px] leading-[24px] font-medium tracking-tight">{review.content}</Text>

      {review.reply ? (
        <View className="mt-2 pl-2 gap-2">
          <View className="flex-row items-center gap-2.5">
            <View className="w-8 h-8 rounded-full bg-gray-50 border border-gray-200/60 items-center justify-center">
              <ChefHat size={16} color="#6B7280" />
            </View>
            <View className="flex-1 min-w-0">
              <Text className="text-xs leading-[15px] font-bold text-[#1A1A1A] tracking-tight">Response from host</Text>
              <Text className="text-[10px] leading-[15px] text-gray-400 font-medium tracking-tight mt-0.5">
                {review.date}
              </Text>
            </View>
          </View>
          <Text className="font-medium text-[#1A1A1A] text-[14px] leading-[23px] pl-[42px] tracking-tight">
            {review.reply}
          </Text>
        </View>
      ) : null}
    </MotiView>
  );
}

/**
 * Full-screen reviews browser: star filter, sort menu, text search and the list. Keeps to itself whether it is open:
 * the restaurant page takes long to render, and does not change by it.
 */
export const ReviewsModal = memo(
  forwardRef<ReviewsHandle, { restaurant: Restaurant }>(function ReviewsModal({ restaurant }, ref) {
    const { name, isOpen, setIsOpen } = useOverlayState();
    const close = useCallback(() => setIsOpen(false), [setIsOpen]);
    useImperativeHandle(ref, () => ({ open: () => setIsOpen(true) }));
    // The reviews are fetched and drawn before they are asked for
    const isPrepared = useIdleReady(2200);
    return (
      <>
        {isOpen && <StatusBar style="dark" animated />}
        <Overlay visible={isOpen} name={name} keepMounted={isPrepared} animationType="panel" onRequestClose={close}>
          <ReviewsSheet restaurant={restaurant} onClose={close} />
        </Overlay>
      </>
    );
  }),
);

/** Does not know whether it is open, so that opening and closing leave the list alone. */
const ReviewsSheet = memo(function ReviewsSheet({
  restaurant,
  onClose,
}: {
  restaurant: Restaurant;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const isTablet = useIsTablet();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [sortBy, setSortBy] = useState("relevant");
  const [selectedRating, setSelectedRating] = useState<number | null>(null);
  const list = useRef<FlatList>(null);
  const sortButton = useRef<View>(null);
  const page = useRef<View>(null);
  /** Where the sort menu opens, `null` while it is closed. */
  const [sortMenuTop, setSortMenuTop] = useState<number | null>(null);
  const isSortOpen = sortMenuTop !== null;
  const sortLabel = SORT_OPTIONS.find((o) => o.value === sortBy)?.label;

  // The menu is drawn over the list, so it has to be told where its button is. Both are measured, for the window of
  // Android starts below the status bar and the page above it
  const openSort = () => {
    page.current?.measureInWindow((_pageX, pageY) =>
      sortButton.current?.measureInWindow((_x, y, _width, height) => setSortMenuTop(y - pageY + height + 8)),
    );
  };

  const {
    reviews,
    total: found,
    isFetching,
    isFetchingMore,
    hasMore,
    loadMore,
    isError,
    error,
    refresh,
  } = useRestaurantReviews(Number(restaurant.id) || null, {
    search: activeSearch,
    rating: selectedRating,
    sort: sortBy,
  });

  const rating = Number(restaurant.averageRating || restaurant.rating || 0);
  const counts = useMemo<Record<number, number>>(
    () => ({
      5: restaurant.fiveStarCount || 0,
      4: restaurant.fourStarCount || 0,
      3: restaurant.threeStarCount || 0,
      2: restaurant.twoStarCount || 0,
      1: restaurant.oneStarCount || 0,
    }),
    [restaurant],
  );
  const total = restaurant.reviewCount ?? Object.values(counts).reduce((sum, n) => sum + n, 0);

  const title = (
    <StickyBar className="flex-row items-center justify-between px-3 py-3 mb-2" style={{ paddingTop: insets.top + 12 }}>
      <View className="flex-1 min-w-0 flex-row items-center gap-4 pl-1">
        <Pressable
          onPress={onClose}
          accessibilityLabel="Back"
          className="w-10 h-10 rounded-full bg-white items-center justify-center border border-gray-100 active:scale-95"
          style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
        >
          <ArrowLeft size={20} color="#374151" />
        </Pressable>
        <View className="flex-1 min-w-0">
          <Text className="text-[28px] leading-[35px] font-anton font-bold uppercase tracking-tight text-[#1A1A1A]">
            Reviews
          </Text>
          <Text numberOfLines={1} className="text-[10px] leading-[15px] font-medium text-gray-500 mt-0.5">
            {restaurant.name}
          </Text>
        </View>
      </View>
      <View
        className="flex-row items-center gap-2 px-3.5 h-9 ml-3 bg-primary rounded-full"
        style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
      >
        <Text className="text-base font-anton font-bold text-[#1A1A1A]">{rating.toFixed(1).replace(".", ",")}</Text>
        <Star size={16} color="#1A1A1A" fill="#1A1A1A" />
      </View>
    </StickyBar>
  );

  const filters = (
    <View className="px-4 gap-4 pb-6">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="-mx-4 flex-grow-0"
        contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingBottom: 8 }}
      >
        {RATINGS.map((stars) => {
          const isActive = selectedRating === stars;
          return (
            <Pressable
              key={String(stars)}
              sound="tap"
              onPress={() => setSelectedRating(isActive ? null : stars)}
              className={`items-center justify-center px-4 py-2.5 rounded-2xl border-2 ${
                isActive ? "bg-primary border-primary" : "bg-white border-gray-100"
              }`}
              style={isActive ? { boxShadow: "0 4px 6px -1px rgba(120,200,65,0.1)" } : undefined}
            >
              <View className="flex-row items-center gap-1">
                <Text
                  className={`text-[10px] leading-[15px] font-anton tracking-wider uppercase ${stars ? "" : "font-semibold"} ${isActive ? "text-[#1A1A1A]" : "text-gray-500"}`}
                >
                  {stars ?? "All"}
                </Text>
                {stars ? (
                  <Star
                    size={10}
                    color={isActive ? "#1A1A1A" : "#9CA3AF"}
                    fill={isActive ? "#1A1A1A" : "transparent"}
                  />
                ) : null}
              </View>
              <Text
                className={`text-[9px] leading-[11px] font-anton tracking-wider mt-0.5 opacity-40 ${isActive ? "text-[#1A1A1A]" : "text-gray-500"}`}
              >
                {stars ? counts[stars] : total} Reviews
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View className="flex-row items-center justify-between pl-2">
        <Text className="text-sm font-bold text-gray-900">{found} reviews</Text>
        <Pressable
          ref={sortButton}
          collapsable={false}
          sound="open"
          onPress={openSort}
          accessibilityLabel={`Sort by: ${sortLabel}`}
          className="min-w-[140px] flex-row items-center gap-2 px-4 py-2.5 bg-slate-50 border-2 border-white rounded-[20px]"
          style={{ boxShadow: "inset 0 0 20px rgba(0,0,0,0.05)" }}
        >
          <MotiView animate={{ rotate: isSortOpen ? "180deg" : "0deg" }} transition={{ type: "timing", duration: 300 }}>
            <ChevronDown size={16} color={isSortOpen ? "#78C841" : "#9CA3AF"} />
          </MotiView>
          <View className="w-px h-3 bg-gray-200" />
          <Text className="text-xs font-bold tracking-tight text-[#1A1A1A]">{sortLabel}</Text>
        </Pressable>
      </View>

      <SearchField
        value={searchQuery}
        onChangeText={setSearchQuery}
        onSubmit={() => setActiveSearch(searchQuery)}
        onClear={() => {
          setSearchQuery("");
          setActiveSearch("");
        }}
        placeholder="Search reviews by content..."
        inset={0.05}
      />
    </View>
  );

  const empty = isFetching ? (
    <View className="px-6">
      <ReviewItemShimmer />
    </View>
  ) : isError ? (
    <EmptyState
      icon={AlertCircle}
      title="An error occurred"
      description={error?.message || "Could not load reviews from server."}
      className="py-12"
    />
  ) : (
    <EmptyState
      icon={activeSearch ? Search : MessageSquare}
      title={activeSearch ? "No results found" : "No reviews yet"}
      description={
        activeSearch
          ? `No reviews found matching keyword "${activeSearch}"`
          : `Restaurant "${restaurant.name}" has no customer reviews yet.`
      }
      className="py-12"
    />
  );

  const isListed = !isFetching && !isError;
  const rows: ("filters" | "empty" | ReviewDisplayItem)[] =
    isListed && reviews.length > 0 ? ["filters", ...reviews] : ["filters", "empty"];

  return (
    <SheetPanel damping={18} height="100%" radius={isTablet ? 40 : 0} isFlush maxWidth={720} className="bg-[#F7F7F7]">
      <OnSheetAway
        onAway={() => {
          setSortMenuTop(null);
          list.current?.scrollToOffset({ offset: 0, animated: false });
        }}
      />
      <FlatList
        ref={list}
        data={rows}
        keyExtractor={(row) => (typeof row === "string" ? row : row.id)}
        renderItem={({ item, index }) => {
          if (item === "filters") return filters;
          if (item === "empty") return empty;
          return <ReviewCard review={item} isLast={index === rows.length - 1} />;
        }}
        onEndReached={loadMore}
        onEndReachedThreshold={0.8}
        ListHeaderComponent={title}
        stickyHeaderIndices={STICKY_TITLE}
        ListFooterComponent={
          isListed && isFetchingMore ? (
            <View className="px-6 pt-4">
              <ReviewItemShimmer />
            </View>
          ) : isListed && !hasMore && reviews.length >= 3 ? (
            <View className="py-8 flex-row items-center justify-center gap-4 opacity-40">
              <View className="h-px bg-gray-400 w-16" />
              <View className="items-center gap-2">
                <CheckCircle2 size={16} color="#9CA3AF" />
                <Text className="text-[11px] font-bold text-gray-400 uppercase font-anton tracking-widest">
                  End of list
                </Text>
              </View>
              <View className="h-px bg-gray-400 w-16" />
            </View>
          ) : null
        }
        refreshControl={
          <PullToRefresh
            onRefresh={refresh}
            pullText="Pull to refresh reviews"
            releaseText="Release to refresh"
            refreshingText="Loading new reviews..."
          />
        }
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        showsVerticalScrollIndicator={false}
      />

      <View ref={page} collapsable={false} pointerEvents="none" className="absolute inset-0" />
      {isSortOpen && <Pressable className="absolute inset-0" sound="close" onPress={() => setSortMenuTop(null)} />}
      <AnimatePresence>
        {isSortOpen && (
          <MotiView
            key="sort-menu"
            from={{ opacity: 0, translateY: -8, scale: 0.92 }}
            animate={{ opacity: 1, translateY: 0, scale: 1 }}
            exit={{ opacity: 0, translateY: -8, scale: 0.92 }}
            transition={{ type: "spring", damping: 20, stiffness: 300 }}
            className="absolute right-4 w-60 p-2 gap-1.5 bg-white rounded-[28px] border border-gray-100"
            style={[MENU_SHADOW, { top: sortMenuTop }]}
          >
            {SORT_OPTIONS.map((option) => {
              const isActive = sortBy === option.value;
              const Icon = option.icon;
              return (
                // Same rows as "Sort by" in the search filters
                <Pressable
                  key={option.value}
                  sound="tap"
                  accessibilityRole="radio"
                  accessibilityState={{ checked: isActive }}
                  onPress={() => {
                    setSortBy(option.value);
                    setSortMenuTop(null);
                  }}
                  className={`p-2 rounded-[20px] border-2 flex-row items-center gap-2.5 ${
                    isActive ? "bg-lime-50 border-lime-100" : "bg-white border-white active:bg-gray-50"
                  }`}
                >
                  <View
                    className={`w-8 h-8 rounded-[12px] items-center justify-center ${isActive ? "bg-lime-200" : "bg-gray-50"}`}
                  >
                    <Icon size={16} color={isActive ? "#4D7C0F" : "#9CA3AF"} strokeWidth={2.5} />
                  </View>
                  <Text
                    className={`flex-1 text-[14px] leading-[17.5px] font-bold tracking-tight ${isActive ? "text-[#1A1A1A]" : "text-gray-500"}`}
                  >
                    {option.label}
                  </Text>
                  <View
                    className={`w-5 h-5 rounded-full items-center justify-center ${isActive ? "bg-lime-500" : "bg-gray-100 scale-90"}`}
                  >
                    {isActive ? <Check size={12} color="#FFFFFF" strokeWidth={4} /> : null}
                  </View>
                </Pressable>
              );
            })}
          </MotiView>
        )}
      </AnimatePresence>
    </SheetPanel>
  );
});
