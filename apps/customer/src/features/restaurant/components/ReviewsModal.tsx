import React, { forwardRef, memo, useCallback, useImperativeHandle, useMemo, useRef, useState } from "react";
import { Animated, FlatList, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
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
  OverlayBackdrop,
  Search,
  Sparkles,
  Star,
  Pressable,
  TrendingDown,
  TrendingUp,
  useOverlayState,
  X,
} from "@repo/ui";
import {
  EmptyState,
  FirstOpen,
  OnSheetAway,
  PullToRefresh,
  SearchField,
  SheetPanel,
  StickyBar,
  useIdleReady,
  useIsTablet,
  useSettled,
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

type Row = "filters" | "empty" | ReviewDisplayItem;
const MENU_SHADOW = { boxShadow: "0 20px 50px -12px rgba(0,0,0,0.25)", transformOrigin: "top right" } as const;

const ReviewCard = memo(function ReviewCard({ review, isLast }: { review: ReviewDisplayItem; isLast: boolean }) {
  return (
    <View className="bg-[#F7F7F7] px-6 pb-6">
      <View className={`pb-4 gap-2 ${isLast ? "" : "border-b border-gray-200/90"}`}>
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
                <Text className="text-xs leading-[15px] font-bold text-[#1A1A1A] tracking-tight">
                  Response from host
                </Text>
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
      </View>
    </View>
  );
});

/** The height of a short review. */
const SHAPE_HEIGHT = 168;

interface ReviewShapesProps {
  top: number;
  /** The height of the filters, which scroll away with the reviews. */
  below: number;
  scroll: Animated.Value;
}

/**
 * Behind the reviews, which cover it: shows where they have not been drawn yet, however fast the list is scrolled.
 * Plain, for nothing should be left to do for it then.
 */
const ReviewShapes = memo(function ReviewShapes({ top, below, scroll }: ReviewShapesProps) {
  const { height } = useWindowDimensions();
  // They begin where the filters end, or they would show around those
  const shift = useMemo(
    () => scroll.interpolate({ inputRange: [0, below], outputRange: [below, 0], extrapolate: "clamp" }),
    [scroll, below],
  );
  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.shapes, { top, transform: [{ translateY: shift }] }]}
    >
      {Array.from({ length: Math.ceil(height / SHAPE_HEIGHT) }, (_, i) => (
        <View key={i} className="gap-3" style={{ height: SHAPE_HEIGHT }}>
          <View className="flex-row items-center gap-3">
            <View className="h-10 w-10 rounded-full bg-gray-200" />
            <View className="gap-1.5">
              <View className="h-4 w-32 rounded bg-gray-200" />
              <View className="h-3 w-24 rounded bg-gray-200/70" />
            </View>
          </View>
          <View className="h-3 w-24 rounded bg-gray-200/70" />
          <View className="h-3.5 w-full rounded bg-gray-200/70" />
          <View className="h-3.5 w-3/4 rounded bg-gray-200/70" />
        </View>
      ))}
    </Animated.View>
  );
});

const styles = StyleSheet.create({ shapes: { overflow: "hidden", paddingHorizontal: 24 } });

/**
 * Full-screen reviews browser: star filter, sort menu, text search and the list. Keeps to itself whether it is open:
 * the restaurant page takes long to render, and does not change by it.
 */
export const ReviewsModal = memo(
  forwardRef<ReviewsHandle, { restaurant: Restaurant }>(function ReviewsModal({ restaurant }, ref) {
    const isTablet = useIsTablet();
    const { name, isOpen, setIsOpen } = useOverlayState();
    const close = useCallback(() => setIsOpen(false), [setIsOpen]);
    useImperativeHandle(ref, () => ({ open: () => setIsOpen(true) }));
    // An empty sheet is there for the first tap. The reviews are fetched and drawn when there is time for it, or else
    // once the sheet stands still
    const isPrepared = useIdleReady(300);
    const isAhead = useIdleReady(2200);
    return (
      <>
        {isOpen && <StatusBar style="dark" animated />}
        <Overlay visible={isOpen} name={name} keepMounted={isPrepared} animationType="panel" onRequestClose={close}>
          {isTablet ? <OverlayBackdrop className="bg-black/40" onPress={close} /> : null}
          <SheetPanel damping={18} height="100%" radius={isTablet ? 48 : 0} isFlush isDrawer className="bg-[#F7F7F7]">
            <FirstOpen isAhead={isAhead}>
              <ReviewsContent restaurant={restaurant} onClose={close} />
            </FirstOpen>
          </SheetPanel>
        </Overlay>
      </>
    );
  }),
);

/** Does not know whether it is open, so that opening and closing leave the list alone. */
const ReviewsContent = memo(function ReviewsContent({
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
  const [filtersHeight, setFiltersHeight] = useState(0);
  const [scroll] = useState(() => new Animated.Value(0));
  const [onScroll] = useState(() =>
    Animated.event([{ nativeEvent: { contentOffset: { y: scroll } } }], { useNativeDriver: true }),
  );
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
  // The shapes answer the tap, and the reviews come once they have been seen
  const question = useMemo(() => [activeSearch, selectedRating, sortBy], [activeSearch, selectedRating, sortBy]);
  const isWaiting = useSettled(question).isWaiting || isFetching;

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

  /** Beside the reviews on a tablet: the rating, and the bars of what it is made of, which filter too. */
  const overview = (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ padding: 28, paddingBottom: 28 + insets.bottom, gap: 24 }}
    >
      <View className="flex-row items-center gap-3">
        <View className="h-12 w-12 items-center justify-center rounded-2xl border border-lime-100 bg-lime-50">
          <MessageSquare size={24} color="#65A30D" />
        </View>
        <View className="flex-1 min-w-0">
          <Text className="text-[28px] leading-[38px] font-anton font-bold uppercase tracking-tight text-[#1A1A1A]">
            Reviews
          </Text>
          <Text numberOfLines={1} className="text-xs font-medium text-gray-500">
            {restaurant.name}
          </Text>
        </View>
      </View>

      <View className="items-center rounded-[32px] border-4 border-gray-200 px-4 py-6">
        <Text className="font-anton text-[72px] font-bold leading-[90px] text-[#1A1A1A]">
          {rating.toFixed(1).replace(".", ",")}
        </Text>
        <View className="flex-row gap-1">
          {[1, 2, 3, 4, 5].map((i) => (
            <Star key={i} size={18} color="#FACC15" fill={i <= Math.round(rating) ? "#FACC15" : "transparent"} />
          ))}
        </View>
        <Text className="mt-2 text-sm font-medium text-gray-500">{total} reviews</Text>
      </View>

      <View className="gap-1">
        <View className="mb-1 h-7 flex-row items-center justify-between">
          <Text className="text-sm font-bold text-gray-900">Rating breakdown</Text>
          {selectedRating ? (
            <Pressable onPress={() => setSelectedRating(null)} hitSlop={8} className="active:opacity-60">
              <Text className="text-xs font-bold text-lime-700">Clear filter</Text>
            </Pressable>
          ) : null}
        </View>
        {[5, 4, 3, 2, 1].map((stars) => {
          const isActive = selectedRating === stars;
          return (
            <Pressable
              key={stars}
              sound="tap"
              onPress={() => setSelectedRating(isActive ? null : stars)}
              accessibilityLabel={`${stars} stars, ${counts[stars]} reviews`}
              className={`h-11 flex-row items-center gap-3 rounded-2xl px-3 ${isActive ? "bg-lime-100" : "active:bg-gray-100"}`}
              style={{ opacity: selectedRating && !isActive ? 0.45 : 1 }}
            >
              <Text className="w-3 text-center text-sm font-bold text-[#1A1A1A]">{stars}</Text>
              <Star size={13} color="#1A1A1A" fill="#1A1A1A" />
              <View className="h-2 flex-1 overflow-hidden rounded-full bg-gray-200">
                <View
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${total > 0 ? (counts[stars]! / total) * 100 : 0}%` }}
                />
              </View>
              <Text className="min-w-[24px] text-right text-xs font-bold text-gray-500">{counts[stars]}</Text>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );

  const sort = (
    <Pressable
      ref={sortButton}
      collapsable={false}
      sound="open"
      onPress={openSort}
      accessibilityLabel={`Sort by: ${sortLabel}`}
      className={`min-w-[140px] flex-row items-center gap-2 px-4 bg-slate-50 border-2 border-white rounded-[20px] ${isTablet ? "h-12" : "py-2.5"}`}
      style={{ boxShadow: "inset 0 0 20px rgba(0,0,0,0.05)" }}
    >
      <MotiView animate={{ rotate: isSortOpen ? "180deg" : "0deg" }} transition={{ type: "timing", duration: 300 }}>
        <ChevronDown size={16} color={isSortOpen ? "#78C841" : "#9CA3AF"} />
      </MotiView>
      <View className="w-px h-3 bg-gray-200" />
      <Text className="text-xs font-bold tracking-tight text-[#1A1A1A]">{sortLabel}</Text>
    </Pressable>
  );
  const search = (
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
      isBar={isTablet}
    />
  );
  const toolbar = (
    <StickyBar className="flex-row items-center gap-3 px-6 pb-6 pt-7">
      <View className="flex-1">{search}</View>
      {sort}
      <Pressable
        onPress={onClose}
        accessibilityLabel="Close"
        className="h-12 w-12 items-center justify-center rounded-full bg-gray-200/70 active:scale-90"
      >
        <X size={22} color="#4B5563" />
      </Pressable>
    </StickyBar>
  );

  const filters = (
    <View className="bg-[#F7F7F7] px-4 gap-4 pb-6">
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
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={stars ? `${stars} stars, ${counts[stars]}` : `All, ${total}`}
              className={`h-12 min-w-[64px] items-center justify-center rounded-2xl border-2 px-4 active:scale-95 ${
                isActive ? "border-primary bg-primary" : "border-gray-100 bg-white"
              }`}
            >
              <View className="flex-row items-center gap-1">
                <Text className={`text-xs font-bold leading-[16px] ${isActive ? "text-[#1A1A1A]" : "text-gray-500"}`}>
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
                className={`text-[10px] font-semibold leading-[14px] ${isActive ? "text-[#1A1A1A]/70" : "text-gray-400"}`}
              >
                {(stars ? (counts[stars] ?? 0) : total).toLocaleString("en-US")}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View className="flex-row items-center justify-between pl-2">
        <Text className="text-sm font-bold text-gray-900">{found} reviews</Text>
        {sort}
      </View>

      {search}
    </View>
  );

  const empty = isWaiting ? (
    <View className="bg-[#F7F7F7] px-6">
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

  const isListed = !isWaiting && !isError;
  const rows: Row[] = isListed && reviews.length > 0 ? ["filters", ...reviews] : ["filters", "empty"];

  return (
    <View className="flex-1">
      <OnSheetAway
        onAway={() => {
          setSortMenuTop(null);
          list.current?.scrollToOffset({ offset: 0, animated: false });
        }}
      />
      <View className="flex-1 flex-row">
        {isTablet ? <View className="w-[36%] max-w-[380px] border-r border-gray-200/80">{overview}</View> : null}
        <View className="flex-1">
          {isListed && reviews.length > 0 && filtersHeight > 0 ? (
            <ReviewShapes top={isTablet ? 104 : insets.top + 80} below={filtersHeight} scroll={scroll} />
          ) : null}
          <Animated.FlatList
            className="flex-1"
            ref={list}
            data={rows}
            onScroll={onScroll}
            scrollEventThrottle={16}
            keyExtractor={(row: Row) => (typeof row === "string" ? row : row.id)}
            renderItem={({ item, index }: { item: Row; index: number }) => {
              if (item === "filters")
                return (
                  <View onLayout={(e) => setFiltersHeight(e.nativeEvent.layout.height)}>
                    {isTablet ? (
                      <Text className="bg-[#F7F7F7] px-7 pb-5 text-sm font-bold text-gray-900">
                        {found} {found === 1 ? "review" : "reviews"}
                      </Text>
                    ) : (
                      filters
                    )}
                  </View>
                );
              if (item === "empty") return empty;
              return <ReviewCard review={item} isLast={index === rows.length - 1} />;
            }}
            // The ones on the screen first, the rest a few at a time
            initialNumToRender={5}
            maxToRenderPerBatch={5}
            windowSize={15}
            updateCellsBatchingPeriod={16}
            onEndReached={loadMore}
            onEndReachedThreshold={2}
            ListHeaderComponent={isTablet ? toolbar : title}
            stickyHeaderIndices={STICKY_TITLE}
            ListFooterComponentStyle={{ flexGrow: 1, backgroundColor: "#F7F7F7", paddingBottom: insets.bottom + 24 }}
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
              ) : (
                <View />
              )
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
            contentContainerStyle={{ flexGrow: 1 }}
            showsVerticalScrollIndicator={false}
          />
        </View>
      </View>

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
            className={`absolute w-60 p-2 gap-1.5 bg-white rounded-[28px] border border-gray-100 ${isTablet ? "right-[84px]" : "right-4"}`}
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
    </View>
  );
});
