import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import { ScrollView, Text, View, useWindowDimensions } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { AnimatePresence, LoadingSpinner, MotiView, RefreshCcw, Store, useLoading, Pressable } from "@repo/ui";
import { AfterSplash, PullToRefresh, LoopView, EASE_WEB, useIsTablet } from "@repo/app-ui";
import {
  AllCategories,
  BackgroundTransition,
  CategoryScroller,
  CategoryScrollerShimmer,
  DistanceWarningHome,
  FloatingScrollTrigger,
  RecommendedSection,
  RestaurantSlider,
} from "@/features/home/components";
import { FeedLayer } from "@/features/home/components/FeedLayer";
import { HomeBell } from "@/features/home/components/HomeBell";
import { useHomePage } from "@/features/home/hooks/useHomePage";
import { useDistanceWarning } from "@/features/home/hooks/useDistanceWarning";
import { DeliveryLocationButton, useDeliveryLocation } from "@/features/location";
import SearchResults from "@/features/search/components/SearchResults";
import { useSearch } from "@/features/search/hooks/useSearch";
import { useSearchRestaurants } from "@/features/search/hooks/useSearchRestaurants";
import { mapMagazineToRestaurantWithMenu } from "@/features/search/utils/mappers";
import { homeAddress } from "@/features/navigation/components/TabletHeader";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";
import { useCurrentPathname } from "@repo/app-ui";
import { useUIStore } from "@/store/uiStore";
import { TABLET_HEADER } from "@/shared/tablet";

const OTHER_TABS = ["/current-orders", "/favorites", "/order-history", "/profile"];
/** Longest exit animation, its delay included */
const HOME_EXIT_MS = 1000;
/** The categories are most of the way by then: building the restaurants of the next one at once would stop them. */
const CATEGORY_MS = 110;
/** Restaurants that are on the phone already are there before anybody has to be told to wait. */
const READY_MS = 260;
/** The height of the address on Home, with the space under it. */
const ADDRESS_HEIGHT = 48;
/** On a tablet: the categories, and the restaurants with what is said about the one in the middle. */
const WIDE_RULER = 240;
const WIDE_SLIDER = 440;
/** How far the finger goes up before the restaurants nearby come. */
const SWIPE_UP = 28;

/** What Home does with the address. Apart from the page, which would render again on every change of tab. */
function HomeRoute({ onRecommend, onBack }: { onRecommend: () => void; onBack: (() => void) | null }) {
  const { recommend } = useLocalSearchParams<{ recommend?: string }>();
  // A restaurant can be open on top of the results: Back must close that first
  const pathname = useCurrentPathname();
  const isOnTop = pathname === "/home";
  useMobileBackHandler(isOnTop && onBack !== null, () => onBack?.());

  // Coming back from another tab shows the plain page, not an old list
  const isOnOtherTab = OTHER_TABS.includes(pathname);
  useEffect(() => {
    if (isOnOtherTab) onBack?.();
  }, [isOnOtherTab, onBack]);

  useEffect(() => {
    if (recommend !== "true") return;
    onRecommend();
    // Used up, so that asking again later still counts as a change
    router.setParams({ recommend: undefined });
  }, [recommend, onRecommend]);
  return null;
}

/**
 * Home slides off the screen but is never removed (`display: "none"` would do that too): building it again froze the
 * way back for over a second. Only its endless animation stops there.
 */
function HomeTrigger({ isHomeShown, onPress }: { isHomeShown: boolean; onPress: () => void }) {
  const [hasLeft, setHasLeft] = useState(false);
  useEffect(() => {
    if (isHomeShown) {
      setHasLeft(false);
      return;
    }
    const timer = setTimeout(() => setHasLeft(true), HOME_EXIT_MS);
    return () => clearTimeout(timer);
  }, [isHomeShown]);
  return hasLeft && !isHomeShown ? null : <FloatingScrollTrigger onPress={onPress} />;
}

/** The restaurants of one category. They go as soon as another one is chosen, before the page is drawn again for it. */
function CategoryLayer({ id, leftId, children }: { id: string; leftId: SharedValue<string>; children: ReactNode }) {
  const style = useAnimatedStyle(() => ({ opacity: withTiming(leftId.value === id ? 0 : 1, { duration: 140 }) }));
  return (
    <Animated.View className="w-full" style={style}>
      {children}
    </Animated.View>
  );
}

interface FindingTastesProps {
  isLoading: boolean;
  /** The category that is shown. */
  id: string;
}
interface FindingTastesHandle {
  /** The page leaves this category. */
  show: (delay: number) => void;
  hide: () => void;
}

/** In the place of the restaurants from the tap on a category until they are there. Apart from the page, see above. */
const FindingTastes = forwardRef(function FindingTastes(
  { isLoading, id }: FindingTastesProps,
  ref: Ref<FindingTastesHandle>,
) {
  const [left, setLeft] = useState<{ id: string; delay: number } | null>(null);
  useImperativeHandle(ref, () => ({ show: (delay) => setLeft({ id, delay }), hide: () => setLeft(null) }), [id]);
  const isLeaving = left?.id === id;
  return (
    <AnimatePresence>
      {isLoading || isLeaving ? (
        <MotiView
          key="finding"
          from={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ type: "timing", duration: 140, delay: isLeaving ? left.delay : 0 }}
          exitTransition={{ type: "timing", duration: 100 }}
          pointerEvents="none"
          className="absolute inset-x-0 top-0 items-center justify-center gap-4 py-20"
        >
          <LoadingSpinner size={48} color="rgba(255,255,255,0.4)" />
          <LoopView from={{ opacity: 1 }} to={{ opacity: 0.5 }} duration={1000} reverse>
            <Text className="text-white/40 text-sm font-medium tracking-widest uppercase">Finding best tastes...</Text>
          </LoopView>
        </MotiView>
      ) : null}
    </AnimatePresence>
  );
});

function HomePage() {
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  // The web page starts below the status bar: its `vh` is the height that is left
  const vh = (screenHeight - insets.top) / 100;
  const isTablet = useIsTablet();
  // What is left of the height of a tablet goes above and below, a little more of it below
  const spare = Math.max(0, screenHeight - insets.top - TABLET_HEADER - WIDE_RULER - WIDE_SLIDER);
  const contentTop = insets.top + (isTablet ? TABLET_HEADER + spare * 0.4 : 14 * vh);
  // `h-[28vh]`, which flexbox shrinks when the slider (min 400) and the bottom nav (`pb-24`) need the room
  const rulerSectionHeight = isTablet
    ? WIDE_RULER
    : Math.max(160, Math.min(28 * vh, screenHeight - contentTop - 400 - 96));
  const addressTop = insets.top + 9.3 * vh;
  const chipTop = insets.top + (isTablet ? TABLET_HEADER + 12 : 15.2 * vh);
  const {
    categories,
    activeCategoryIndex,
    activeCategory,
    restaurantsInCategory,
    activeRestaurantIndex,
    backgroundImage,
    prepareCategory,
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

  // A tap on a category moves the labels and lets go of the restaurants, the next ones are built right after that
  const leftCategory = useSharedValue("");
  const finding = useRef<FindingTastesHandle>(null);
  const categoryTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(categoryTimer.current), []);
  const activeId = String(activeCategory?.id ?? "");
  const pickCategory = useCallback(
    (index: number) => {
      clearTimeout(categoryTimer.current);
      const isSame = index === activeCategoryIndex;
      leftCategory.value = isSame ? "" : activeId;
      if (isSame) return finding.current?.hide();
      finding.current?.show(prepareCategory(index) ? READY_MS : 0);
      categoryTimer.current = setTimeout(() => handleCategoryChange(index), CATEGORY_MS);
    },
    [activeCategoryIndex, activeId, handleCategoryChange, leftCategory, prepareCategory],
  );

  const setRecommendedMode = useUIStore((s) => s.setRecommendedMode);
  const setHomePhoto = useUIStore((s) => s.setHomePhoto);
  useEffect(() => setHomePhoto(backgroundImage), [backgroundImage, setHomePhoto]);
  const setLocationPickerOpen = useUIStore((s) => s.setLocationPickerOpen);
  const setHeaderVisible = useUIStore((s) => s.setHeaderVisible);
  const setBottomNavVisible = useUIStore((s) => s.setBottomNavVisible);

  const [showRecommended, setShowRecommended] = useState(false);
  // The slides start at the tap itself: this page takes a while to render
  const isAway = useSharedValue(false);
  const isFeedOn = useSharedValue(false);
  const openRecommended = useCallback(() => {
    isAway.value = true;
    isFeedOn.value = true;
    setShowRecommended(true);
  }, [isAway, isFeedOn]);

  // The page fits on the screen, so scrolling down in it asks for what comes next
  const [heights, setHeights] = useState({ page: 0, content: 0 });
  const swipeUp = useMemo(
    () =>
      Gesture.Pan()
        .enabled(heights.content <= heights.page + 1)
        .activeOffsetY(-SWIPE_UP)
        .failOffsetY(12)
        .failOffsetX([-SWIPE_UP, SWIPE_UP])
        .onStart(() => {
          isAway.value = true;
          isFeedOn.value = true;
          runOnJS(openRecommended)();
        }),
    [heights, isAway, isFeedOn, openRecommended],
  );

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
    { latitude: deliveryLocation.latitude, longitude: deliveryLocation.longitude },
    { enabled: showRecommended && !isLocationLoading },
  );

  // Stable random seed for this mount so layouts do not reshuffle on every render
  const sessionSeed = useMemo(() => Math.floor(Math.random() * 1000000), []);
  const recommendedResults = useMemo(
    () => apiRestaurants.map((magazine, index) => mapMagazineToRestaurantWithMenu(magazine, index, sessionSeed)),
    [apiRestaurants, sessionSeed],
  );

  // Hide the global loading overlay shown while transitioning from login
  const { hide } = useLoading();
  useEffect(() => {
    const timer = setTimeout(hide, 1500);
    return () => clearTimeout(timer);
  }, [hide]);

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

  const closeRecommended = useCallback(() => setShowRecommended(false), []);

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
  }, [showRecommended, isSearchMode, setHeaderVisible, setBottomNavVisible, setRecommendedMode]);

  // Signing out removes Home: the next user starts with the plain page
  useEffect(
    () => () => {
      setRecommendedMode(false);
      clearSearch();
    },
    [setRecommendedMode, clearSearch],
  );

  // External reset (logo press in the layout). Not a value of the page, which would render once more for it
  useEffect(
    () =>
      useUIStore.subscribe((ui, before) => {
        if (before.isRecommendedMode && !ui.isRecommendedMode) setShowRecommended(false);
      }),
    [],
  );

  // Entering search mode leaves the recommended view
  useEffect(() => {
    if (isSearchMode) setShowRecommended(false);
  }, [isSearchMode]);

  const handleRefresh = async () => {
    await onRefresh();
  };

  const showHome = !isSearchMode && !showRecommended;

  useEffect(() => {
    isAway.value = !showHome;
    isFeedOn.value = showRecommended && !isSearchMode;
  }, [showHome, showRecommended, isSearchMode, isAway, isFeedOn]);
  const feedProgress = useDerivedValue<number>(() =>
    withTiming(isFeedOn.value ? 1 : 0, { duration: 600, easing: EASE_WEB }),
  );
  const photoSlide = useAnimatedStyle(() => ({
    transform: [
      { translateY: isAway.value ? withDelay(100, withTiming(-screenHeight, { duration: 600, easing: EASE_WEB })) : 0 },
    ],
  }));
  const contentSlide = useAnimatedStyle(() => ({
    transform: [
      { translateY: isAway.value ? withDelay(150, withTiming(screenHeight, { duration: 800, easing: EASE_WEB })) : 0 },
    ],
  }));

  const categoriesEmpty = !isCategoriesLoading && (isCategoriesError || categories.length === 0);

  return (
    <View className="flex-1 bg-[#1A1A1A]">
      <HomeRoute
        onRecommend={openRecommended}
        onBack={showRecommended ? closeRecommended : isSearchMode ? clearSearch : null}
      />

      {/* Animated food background */}
      <Animated.View style={[{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }, photoSlide]}>
        <BackgroundTransition imageUrl={backgroundImage} categoryName={activeCategory?.name} />
      </Animated.View>

      {/* Main content */}
      <Animated.View
        pointerEvents={showHome ? "auto" : "none"}
        style={[{ flex: 1, zIndex: showDistanceWarning ? 100 : 10 }, contentSlide]}
      >
        <GestureDetector gesture={swipeUp}>
          <View collapsable={false} className="flex-1">
            <ScrollView
              className="flex-1"
              onLayout={({ nativeEvent: { layout } }) => setHeights((last) => ({ ...last, page: layout.height }))}
              onContentSizeChange={(_, content) => setHeights((last) => ({ ...last, content }))}
              showsVerticalScrollIndicator={false}
              overScrollMode="never"
              contentContainerStyle={{ minHeight: "100%", paddingTop: contentTop, paddingBottom: isTablet ? 24 : 96 }}
              refreshControl={
                <PullToRefresh
                  onRefresh={handleRefresh}
                  pullText="Kéo để cập nhật món mới"
                  releaseText="Thả để làm mới ngay"
                  refreshingText="Đang tìm món ngon..."
                />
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
                      <AfterSplash>
                        <CategoryScrollerShimmer />
                      </AfterSplash>
                    ) : (
                      <CategoryScroller
                        categories={categories}
                        activeIndex={activeCategoryIndex}
                        onCategoryChange={pickCategory}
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
                    <FindingTastes
                      ref={finding}
                      isLoading={isHomeRestaurantsLoading || isCategoriesLoading}
                      id={activeId}
                    />
                    {isHomeRestaurantsLoading || isCategoriesLoading ? null : (
                      <CategoryLayer key={activeId} id={activeId} leftId={leftCategory}>
                        <MotiView
                          from={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ type: "timing", duration: 140 }}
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
                      </CategoryLayer>
                    )}
                  </MotiView>
                </>
              )}
            </ScrollView>
          </View>
        </GestureDetector>

        {/* Delivery location + all categories (absolute, above the scroller) */}
        {isTablet ? null : (
          <MotiView
            from={{ opacity: 0, translateY: 80 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: "timing", duration: 600 }}
            className="absolute left-3 right-3"
            style={{ top: addressTop, zIndex: showDistanceWarning ? 110 : 50 }}
            pointerEvents="box-none"
          >
            <DeliveryLocationButton variant="compact" />
          </MotiView>
        )}

        <AllCategories
          categories={categories}
          activeIndex={activeCategoryIndex}
          onSelect={pickCategory}
          chipTop={chipTop}
          panelTop={isTablet ? chipTop : insets.top + 18 * vh}
        />

        {isTablet ? <HomeBell /> : null}
        {!categoriesEmpty && <HomeTrigger isHomeShown={showHome} onPress={openRecommended} />}
      </Animated.View>

      <DistanceWarningHome
        isOpen={showDistanceWarning}
        distance={distance}
        place={
          isTablet
            ? { top: insets.top + TABLET_HEADER, left: homeAddress.left }
            : { top: addressTop + ADDRESS_HEIGHT, left: 12 }
        }
        address={
          isTablet
            ? { ...homeAddress, top: insets.top, height: TABLET_HEADER }
            : { top: addressTop, left: 12, right: 12 }
        }
        onClose={() => setShowDistanceWarning(false)}
        onChangeAddress={() => setLocationPickerOpen(true)}
      />

      {/* Recommended feed (slides up over Home) */}
      <FeedLayer isShown={showRecommended && !isSearchMode} progress={feedProgress}>
        <RecommendedSection
          isShown={showRecommended && !isSearchMode}
          results={recommendedResults}
          onBackToHome={closeRecommended}
          isLoading={isRestaurantsLoading}
          hasNextPage={recommendedHasNextPage}
          onLoadMore={recommendedFetchNextPage}
          isLoadingMore={recommendedIsFetchingNextPage}
          totalResults={recommendedTotalCount}
          onRefresh={recommendedRefresh}
        />
      </FeedLayer>

      {/* Search results */}
      {isSearchMode && (
        <View
          style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 40 }}
          className="bg-[#F7F7F7]"
        >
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
              openRecommended();
            }}
            onRefresh={async () => {
              await refreshSearch();
            }}
          />
        </View>
      )}
    </View>
  );
}

export default React.memo(HomePage);
