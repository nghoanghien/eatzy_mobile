import React, { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { List as ListIcon } from "lucide-react-native";
import { AnimatePresence, Glass, LoadingSpinner, MotiView, RefreshCcw, Store, useLoading, Overlay } from "@repo/ui";
import { PullToRefresh } from "@/components/ui/PullToRefresh";
import { LoopView } from "@/components/ui/LoopView";
import {
  BackgroundTransition,
  CategoryScroller,
  CategoryScrollerShimmer,
  DistanceWarningHome,
  FloatingScrollTrigger,
  RecommendedSection,
  RestaurantSlider,
} from "@/features/home/components";
import { useHomePage } from "@/features/home/hooks/useHomePage";
import { useDistanceWarning } from "@/features/home/hooks/useDistanceWarning";
import { DeliveryLocationButton, useDeliveryLocation } from "@/features/location";
import SearchResults from "@/features/search/components/SearchResults";
import { useSearch } from "@/features/search/hooks/useSearch";
import { useSearchRestaurants } from "@/features/search/hooks/useSearchRestaurants";
import { mapMagazineToRestaurantWithMenu } from "@/features/search/utils/mappers";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";
import { useCurrentPathname } from "@/hooks/useCurrentPathname";
import { useUIStore } from "@/store/uiStore";
import { webTiming } from "@/shared/motion";

export default function HomePage() {
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  // The web page starts below the status bar: its `vh` is the height that is left
  const vh = (screenHeight - insets.top) / 100;
  const contentTop = insets.top + 14 * vh;
  // `h-[28vh]`, which flexbox shrinks when the slider (min 400) and the bottom nav (`pb-24`) need the room
  const rulerSectionHeight = Math.max(160, Math.min(28 * vh, screenHeight - contentTop - 400 - 96));
  const {
    categories,
    activeCategoryIndex,
    activeCategory,
    restaurantsInCategory,
    activeRestaurantIndex,
    backgroundImage,
    handleCategoryChange,
    handleRestaurantChange,
    isCategoriesLoading,
    isCategoriesError,
    refetchCategories,
    isRestaurantsLoading: isHomeRestaurantsLoading,
    goToNextRestaurant,
    goToPreviousRestaurant,
    isFetchingNextPage,
    hasNextPage,
    refresh: onRefresh,
  } = useHomePage();

  const setRecommendedMode = useUIStore((s) => s.setRecommendedMode);
  const setHomePhoto = useUIStore((s) => s.setHomePhoto);
  useEffect(() => setHomePhoto(backgroundImage), [backgroundImage, setHomePhoto]);
  const setLocationPickerOpen = useUIStore((s) => s.setLocationPickerOpen);
  const setHeaderVisible = useUIStore((s) => s.setHeaderVisible);
  const setBottomNavVisible = useUIStore((s) => s.setBottomNavVisible);
  const isRecommendedMode = useUIStore((s) => s.isRecommendedMode);

  const [showAllCategories, setShowAllCategories] = useState(false);
  const [showRecommended, setShowRecommended] = useState(false);

  const params = useLocalSearchParams<{ recommend?: string }>();

  // A restaurant can be open on top of the results: Back must close that first
  const isOnTop = useCurrentPathname() === "/home";
  useMobileBackHandler(isOnTop && showRecommended, () => setShowRecommended(false));
  useMobileBackHandler(showAllCategories, () => setShowAllCategories(false));

  const { location: deliveryLocation, isLoading: isLocationLoading } = useDeliveryLocation();

  // Recommended (nearby) feed
  const {
    restaurants: apiRestaurants,
    isLoading: isRestaurantsLoading,
    hasNextPage: recommendedHasNextPage,
    fetchNextPage: recommendedFetchNextPage,
    isFetchingNextPage: recommendedIsFetchingNextPage,
    totalCount: recommendedTotalCount,
    refresh: recommendedRefresh,
  } = useSearchRestaurants(
    showRecommended
      ? { latitude: deliveryLocation.latitude, longitude: deliveryLocation.longitude }
      : null,
    { enabled: showRecommended && !isLocationLoading }
  );

  // Stable random seed for this mount so layouts do not reshuffle on every render
  const sessionSeed = useMemo(() => Math.floor(Math.random() * 1000000), []);
  const recommendedResults = useMemo(
    () => apiRestaurants.map((magazine, index) => mapMagazineToRestaurantWithMenu(magazine, index, sessionSeed)),
    [apiRestaurants, sessionSeed]
  );

  // Hide the global loading overlay shown while transitioning from login
  const { hide } = useLoading();
  useEffect(() => {
    const timer = setTimeout(hide, 1500);
    return () => clearTimeout(timer);
  }, [hide]);

  useEffect(() => {
    if (params.recommend !== "true") return;
    setShowRecommended(true);
    // Used up, so that asking again later still counts as a change
    router.setParams({ recommend: undefined });
  }, [params.recommend]);

  const {
    searchResults,
    isSearching,
    isSearchMode,
    clearSearch,
    searchQuery,
    filters,
    isLoadingMore,
    hasMore,
    loadMore,
    totalResults,
    refresh: refreshSearch,
  } = useSearch();

  useMobileBackHandler(isOnTop && isSearchMode, clearSearch);

  const { showDistanceWarning, setShowDistanceWarning, distance } = useDistanceWarning({
    isSearchMode,
    showRecommended,
    deliveryLocation,
  });

  // Keep the shell (header / bottom nav) in sync with the recommended mode
  useEffect(() => {
    setHeaderVisible(true);
    setBottomNavVisible(true);
    setRecommendedMode(showRecommended);
  }, [showRecommended, setHeaderVisible, setBottomNavVisible, setRecommendedMode]);

  // Another tab replaces Home: come back to the plain page, not to an old list
  useEffect(
    () => () => {
      setRecommendedMode(false);
      clearSearch();
    },
    [setRecommendedMode, clearSearch]
  );

  // External reset (logo press in the layout)
  useEffect(() => {
    if (!isRecommendedMode && showRecommended) setShowRecommended(false);
  }, [isRecommendedMode]); // eslint-disable-line react-hooks/exhaustive-deps

  // Entering search mode leaves the recommended view
  useEffect(() => {
    if (isSearchMode) setShowRecommended(false);
  }, [isSearchMode]);

  const handleRefresh = async () => {
    await onRefresh();
  };

  const showHome = !isSearchMode && !showRecommended;
  const categoriesEmpty = !isCategoriesLoading && (isCategoriesError || categories.length === 0);

  return (
    <View className="flex-1 bg-[#1A1A1A]">
      {/* Animated food background */}
      <AnimatePresence>
        {showHome && (
          <MotiView
            key="home-bg"
            from={{ translateY: 0 }}
            animate={{ translateY: 0 }}
            exit={{ translateY: -screenHeight }}
            transition={webTiming(600, 100)}
            style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
          >
            <BackgroundTransition imageUrl={backgroundImage} categoryName={activeCategory?.name} />
          </MotiView>
        )}
      </AnimatePresence>

      {/* Main content */}
      <AnimatePresence>
        {showHome && (
          <MotiView
            key="home-content"
            from={{ opacity: 1, translateY: 0 }}
            animate={{ opacity: 1, translateY: 0 }}
            exit={{ translateY: screenHeight }}
            transition={webTiming(800, 150)}
            style={{ flex: 1, zIndex: showDistanceWarning ? 100 : 10 }}
          >
            <ScrollView
              className="flex-1"
              showsVerticalScrollIndicator={false}
              overScrollMode="never"
              contentContainerStyle={{ minHeight: "100%", paddingTop: contentTop, paddingBottom: 96 }}
              refreshControl={
                <PullToRefresh onRefresh={handleRefresh} pullText="Kéo để cập nhật món mới" releaseText="Thả để làm mới ngay" refreshingText="Đang tìm món ngon..." />
              }
            >
              {categoriesEmpty ? (
                <MotiView
                  from={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex-1 items-center justify-center px-6 py-20"
                >
                  <View className="relative mb-6">
                    <View className="w-16 h-16 rounded-[24px] bg-white/20 items-center justify-center border border-white/5">
                      <Store size={32} color="rgba(255,255,255,0.3)" strokeWidth={1.2} />
                    </View>
                    <View className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-white/10 items-center justify-center border-2 border-[#1A1A1A]">
                      <RefreshCcw size={16} color="rgba(255,255,255,0.4)" strokeWidth={2.5} />
                    </View>
                  </View>
                  <Text className="text-base font-bold text-white tracking-tight mb-2">
                    {isCategoriesError ? "Lỗi tải dữ liệu" : "Chưa có danh mục nào"}
                  </Text>
                  <Text className="text-[13px] text-gray-400 font-medium leading-5 text-center max-w-[280px] mb-8">
                    {isCategoriesError
                      ? "Đã có lỗi xảy ra khi tải danh mục quán ăn, vui lòng thử lại."
                      : "Ứng dụng đang trong quá trình cập nhật danh mục mới, quay lại sau nhé!"}
                  </Text>
                  <Pressable
                    onPress={() => void refetchCategories()}
                    disabled={isCategoriesLoading}
                    className="flex-row items-center gap-2.5 px-8 py-3 bg-primary/60 border-2 border-white/20 rounded-full active:scale-95"
                  >
                    <RefreshCcw size={16} color="rgba(255,255,255,0.9)" strokeWidth={2.5} />
                    <Text className="text-white/90 font-anton text-lg uppercase">Tải lại ngay</Text>
                  </Pressable>
                </MotiView>
              ) : (
                <>
                  {/* Category ruler */}
                  <MotiView
                    from={{ opacity: 0, translateY: 80 }}
                    animate={{ opacity: 1, translateY: 0 }}
                    transition={{ type: "timing", delay: 150, duration: 400 }}
                    style={{ height: rulerSectionHeight }}
                    className="items-center justify-center"
                  >
                    {isCategoriesLoading ? (
                      <CategoryScrollerShimmer />
                    ) : (
                      <CategoryScroller
                        categories={categories}
                        activeIndex={activeCategoryIndex}
                        onCategoryChange={handleCategoryChange}
                      />
                    )}
                  </MotiView>

                  {/* Restaurant slider */}
                  <MotiView
                    from={{ opacity: 0, translateY: 80 }}
                    animate={{ opacity: 1, translateY: 0 }}
                    transition={{ type: "timing", delay: 150, duration: 400 }}
                    style={{ minHeight: 400 }}
                    className="flex-1 items-center"
                  >
                    {isHomeRestaurantsLoading || isCategoriesLoading ? (
                      <View className="w-full items-center justify-center gap-4 py-20">
                        <LoadingSpinner size={48} color="rgba(255,255,255,0.4)" />
                        <LoopView from={{ opacity: 1 }} to={{ opacity: 0.5 }} duration={1000} reverse>
                          <Text className="text-white/40 text-sm font-medium tracking-widest uppercase">
                            Finding best tastes...
                          </Text>
                        </LoopView>
                      </View>
                    ) : (
                      <MotiView
                        key={activeCategory?.id}
                        from={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ type: "timing", duration: 120 }}
                        className="w-full"
                      >
                        <RestaurantSlider
                          restaurants={restaurantsInCategory}
                          activeIndex={activeRestaurantIndex}
                          onRestaurantChange={handleRestaurantChange}
                          onNext={goToNextRestaurant}
                          onPrevious={goToPreviousRestaurant}
                          isFetchingNextPage={isFetchingNextPage}
                          hasNextPage={hasNextPage}
                        />
                      </MotiView>
                    )}
                  </MotiView>
                </>
              )}
            </ScrollView>

            {/* Delivery location + all categories (absolute, above the scroller) */}
            <MotiView
              from={{ opacity: 0, translateY: 80 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: "timing", duration: 600 }}
              className="absolute left-3 right-3"
              style={{ top: insets.top + 9.3 * vh, zIndex: showDistanceWarning ? 110 : 50 }}
              pointerEvents="box-none"
            >
              <DeliveryLocationButton variant="compact" />
            </MotiView>

            <MotiView
              from={{ opacity: 0, translateY: 80 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: "timing", duration: 600 }}
              className="absolute right-3 z-30"
              style={{ top: insets.top + 15.2 * vh }}
            >
              <Pressable onPress={() => setShowAllCategories(true)} className="active:scale-[0.97]">
                <Glass className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 overflow-hidden">
                  <ListIcon size={16} color="#fff" />
                  <Text className="text-white text-xs font-medium">All categories</Text>
                </Glass>
              </Pressable>
            </MotiView>

            {!categoriesEmpty && <FloatingScrollTrigger onPress={() => setShowRecommended(true)} />}
          </MotiView>
        )}
      </AnimatePresence>

      <DistanceWarningHome
        isOpen={showDistanceWarning}
        distance={distance}
        onClose={() => setShowDistanceWarning(false)}
        onChangeAddress={() => setLocationPickerOpen(true)}
      />

      {/* Recommended feed (slides up over Home) */}
      <AnimatePresence>
        {showRecommended && !isSearchMode && (
          <MotiView
            key="recommended"
            from={{ opacity: 0, translateY: screenHeight }}
            animate={{ opacity: 1, translateY: 0 }}
            exit={{ opacity: 0, translateY: screenHeight }}
            transition={webTiming(600)}
            style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 40 }}
            className="bg-[#F7F7F7]"
          >
            <RecommendedSection
              results={recommendedResults}
              onBackToHome={() => setShowRecommended(false)}
              isLoading={isRestaurantsLoading}
              hasNextPage={recommendedHasNextPage}
              onLoadMore={recommendedFetchNextPage}
              isLoadingMore={recommendedIsFetchingNextPage}
              totalResults={recommendedTotalCount}
              onRefresh={recommendedRefresh}
            />
          </MotiView>
        )}
      </AnimatePresence>

      {/* Search results */}
      {isSearchMode && (
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 40 }} className="bg-[#F7F7F7]">
          <SearchResults
            results={searchResults}
            searchQuery={searchQuery}
            isLoading={isSearching}
            filters={filters}
            isLoadingMore={isLoadingMore}
            hasMore={hasMore}
            onLoadMore={loadMore}
            totalResults={totalResults}
            onShowRecommendations={() => {
              clearSearch();
              setShowRecommended(true);
            }}
            onRefresh={async () => {
              await refreshSearch();
            }}
          />
        </View>
      )}

      {/* All categories picker */}
      <Overlay visible={showAllCategories} onRequestClose={() => setShowAllCategories(false)}>
        <Pressable className="flex-1 bg-black/60" onPress={() => setShowAllCategories(false)}>
          {/* Unfolds from the "All categories" chip (web: shared `layoutId="all-categories"`) */}
          <MotiView
            from={{ opacity: 0, scale: 0.4, translateX: 70, translateY: -30 }}
            animate={{ opacity: 1, scale: 1, translateX: 0, translateY: 0 }}
            transition={{ type: "spring", damping: 18, stiffness: 150 }}
            className="absolute right-6 w-[280px] max-w-[92%]"
            style={{ top: insets.top + 18 * vh }}
          >
            <Pressable>
              <Glass className="rounded-2xl bg-black/50 backdrop-blur-xl border border-white/20 overflow-hidden">
                <View className="p-4 border-b border-white/10 flex-row items-center gap-2">
                  <ListIcon size={20} color="rgba(255,255,255,0.9)" />
                  <Text className="text-sm font-semibold text-white/90">Categories</Text>
                </View>
                <ScrollView style={{ maxHeight: screenHeight * 0.78 - insets.top - 60 }} contentContainerStyle={{ padding: 8 }}>
                  {categories.map((c, idx) => (
                    <Pressable
                      key={c.id}
                      onPress={() => {
                        handleCategoryChange(idx);
                        setShowAllCategories(false);
                      }}
                      className={`px-4 py-3 flex-row items-center justify-between active:bg-white/10 ${idx < categories.length - 1 ? "border-b border-white/10" : ""}`}
                    >
                      <Text className="text-base font-medium text-white">{c.name}</Text>
                      {idx === activeCategoryIndex && (
                        <View className="px-2 py-0.5 rounded-full bg-white/10 border border-white/20">
                          <Text className="text-xs text-white">Active</Text>
                        </View>
                      )}
                    </Pressable>
                  ))}
                </ScrollView>
              </Glass>
            </Pressable>
          </MotiView>
        </Pressable>
      </Overlay>
    </View>
  );
}
