import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Text, View } from "react-native";
import Animated, {
  runOnJS,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Dish, MenuCategory } from "@repo/types";
import { ArrowLeft, ChevronLeft, MotiView, Store, useLoading, Pressable, useOverlayState, playUiSound } from "@repo/ui";
import { useRestaurantCart } from "@/features/cart/hooks/useCart";
import DishCustomizeDrawer, {
  type DishCustomizeHandle,
  type DishCustomizePayload,
} from "@/features/cart/components/DishCustomizeDrawer";
import FloatingRestaurantCart from "@/features/cart/components/FloatingRestaurantCart";
import DistanceWarningModal from "@/features/checkout/components/DistanceWarningModal";
import { useDeliveryDistanceValidator } from "@/features/checkout/hooks/useDeliveryDistanceValidator";
import { useFavorites } from "@/features/favorites/hooks/useFavorites";
import { PageHeader } from "@/features/navigation/components/TabletHeader";
import { useRestaurantWithMenu } from "@/features/restaurant";
import { HERO_SPACE, RestaurantAvatar, RestaurantHero } from "@/features/restaurant/components/RestaurantHero";
import {
  RestaurantHeader,
  RestaurantRating,
  RestaurantShipping,
} from "@/features/restaurant/components/RestaurantInfo";
import { RestaurantCategoryTabs, RestaurantMenu } from "@/features/restaurant/components/RestaurantMenu";
import { RestaurantVouchers } from "@/features/restaurant/components/RestaurantVouchers";
import { ReviewsModal, type ReviewsHandle } from "@/features/restaurant/components/ReviewsModal";
import { HERO_TOP, WideHero, WideInfo, useWideRestaurant } from "@/features/restaurant/components/WideRestaurant";
import StoreClosedModal from "@/features/restaurant/components/StoreClosedModal";
import { useRestaurantShippingInfo } from "@/features/restaurant/hooks/useRestaurantShippingInfo";
import { RestaurantDetailShimmer } from "@/components/shimmer";
import { useUIStore } from "@/store/uiStore";
import { sileo, black, Scrim, useIsTablet } from "@repo/app-ui";
import { flyToCart, type Rect } from "@/components/fly/flyToCart";
import { useGoBack } from "@/hooks/useGoBack";
import { useScreenStages } from "@/hooks/useScreenStages";

const TOP_BAR_HEIGHT = 56;
const TABS_HEIGHT = 60;
/** Space kept above a section after tapping its tab (web: 125px). */
const TABS_SCROLL_OFFSET = 125;

/** By itself: the page need not render when it is scrolled, or when another one comes over it or leaves again. */
function PageStatusBar({ scrollY, isAlways }: { scrollY: SharedValue<number>; isAlways: boolean | null }) {
  // Light icons over the photo, dark ones once the top bar has covered it
  const [isBarSolid, setIsBarSolid] = useState(false);
  useAnimatedReaction(
    () => scrollY.value > 50,
    (isSolid, wasSolid) => {
      if (isSolid !== wasSolid) runOnJS(setIsBarSolid)(isSolid);
    },
  );
  const isDark = isAlways ?? isBarSolid;
  const [isFocused, setIsFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      return () => setIsFocused(false);
    }, []),
  );
  const isPageCovered = useUIStore((s) => s.isCartOpen || s.isOrdersDrawerOpen);
  return isFocused && !isPageCovered ? <StatusBar style={isDark ? "dark" : "light"} animated /> : null;
}

/** Slides in with grey shapes: the page itself takes long to render, and would hold up the tap that opens it. */
export default function RestaurantDetailPage() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const data = useRestaurantWithMenu(slug);
  const stage = useScreenStages(1);
  return (
    <View className="flex-1 bg-[#F7F7F7]">
      {stage === 0 || data.isLoading ? <RestaurantDetailShimmer /> : <RestaurantDetail data={data} />}
      <PageHeader look="restaurant" />
    </View>
  );
}

function RestaurantDetail({ data }: { data: ReturnType<typeof useRestaurantWithMenu> }) {
  const { restaurant, categories: apiCategories, dishes: apiDishes, isLoading, detail } = data;
  const router = useRouter();
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const { hide } = useLoading();
  const setLocationPickerOpen = useUIStore((s) => s.setLocationPickerOpen);

  // Sorted categories, skipping empty ones
  const categories: MenuCategory[] = useMemo(() => {
    const sorted = [...(apiCategories || [])].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
    return sorted.filter((cat) => apiDishes?.some((dish) => dish.menuCategoryId === cat.id));
  }, [apiCategories, apiDishes]);

  const firstDish = useMemo(
    () => apiDishes?.find((dish) => dish.menuCategoryId === categories[0]?.id),
    [apiDishes, categories],
  );

  // Dismiss the global "opening restaurant" loader once data is in
  useEffect(() => {
    if (isLoading) return;
    const timer = setTimeout(hide, 1000);
    return () => clearTimeout(timer);
  }, [hide, isLoading]);

  const numericRestaurantId = restaurant ? Number(restaurant.id) : null;
  const { addToCart, cartItems, updateItemQuantity, removeItem, isUpdating } = useRestaurantCart(numericRestaurantId);
  const { isFavorite, toggleFavorite, isMutating } = useFavorites();
  const favorited = numericRestaurantId ? isFavorite(numericRestaurantId) : false;

  const {
    baseFee,
    finalFee,
    distance,
    hasFreeship,
    isLoading: isLoadingShipping,
    selectedLocation,
  } = useRestaurantShippingInfo(numericRestaurantId);
  const { showWarning, setShowWarning, handleRestrictedAction, maxDistance, isOverDistance } =
    useDeliveryDistanceValidator(distance);

  // Each keeps to itself whether it is open: this page takes long to render, and does not change by it
  const dishDrawer = useRef<DishCustomizeHandle>(null);
  const reviews = useRef<ReviewsHandle>(null);
  const { name: closedName, isOpen: showClosedModal, setIsOpen: setShowClosedModal } = useOverlayState();

  // Closed store takes priority over the distance warning
  useEffect(() => {
    if (!isLoading && restaurant && restaurant.status !== "OPEN") {
      setShowClosedModal(true);
      if (showWarning) setShowWarning(false);
    }
  }, [restaurant?.status, isLoading]); // eslint-disable-line react-hooks/exhaustive-deps

  // ----- Scroll spy & jump-to-category -----
  // Everything that follows the scroll runs on the UI thread; React only hears about a new active category.
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const scrollY = useSharedValue(0);
  const tabsY = useSharedValue(Number.MAX_SAFE_INTEGER);
  const menuY = useRef(0);
  const sectionY = useRef<Record<string, number>>({});
  const sectionTops = useSharedValue<{ id: string; top: number }[]>([]);
  const spiedId = useSharedValue<string | null>(null);
  const tabsOffset = useSharedValue(0);
  const isPinned = useSharedValue(false);
  // On a tablet the menu scrolls by itself, below the bar at the top of the app
  const isTablet = useIsTablet();
  const wide = useWideRestaurant();
  const headerHeight = isTablet ? 0 : TOP_BAR_HEIGHT + insets.top;

  const syncSectionTops = useCallback(() => {
    sectionTops.value = categories
      .filter((c) => sectionY.current[c.id] !== undefined)
      .map((c) => ({ id: c.id, top: menuY.current + sectionY.current[c.id] }));
  }, [categories, sectionTops]);

  const handleScroll = useAnimatedScrollHandler((e) => {
    const y = e.contentOffset.y;
    scrollY.value = y;
    // Active category = last section whose top passed the sticky header
    const probe = y + headerHeight + TABS_HEIGHT + 40;
    let current: string | null = null;
    for (const s of sectionTops.value) if (s.top <= probe) current = s.id;
    if (current) spiedId.value = current;
    isPinned.value = y >= tabsY.value - headerHeight;
  });

  const barStyle = useAnimatedStyle(() => ({ opacity: Math.min(Math.max(scrollY.value, 0) / 100, 1) }));
  const barBackStyle = useAnimatedStyle(() => ({ opacity: Math.min(Math.max(scrollY.value, 0) / 50, 1) }));
  const barTitleStyle = useAnimatedStyle(() => ({ opacity: Math.min(Math.max(0, (scrollY.value - 50) / 50), 1) }));
  const roundBackStyle = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, 1 - scrollY.value / 50)) }));
  const pinnedStyle = useAnimatedStyle(() => ({ transform: [{ translateY: isPinned.value ? 0 : -2000 }] }));

  const scrollToCategory = (id: string) => {
    const top = sectionY.current[id];
    if (top === undefined) return;
    scrollRef.current?.scrollTo({
      y: menuY.current + top - (isTablet ? 100 : TABS_SCROLL_OFFSET + insets.top),
      animated: true,
    });
  };

  const handleDishPress = (dish: Dish) => {
    if (restaurant?.status !== "OPEN") {
      sileo.error({ actionType: "store_closed", description: restaurant?.name });
      return;
    }
    dishDrawer.current?.open(dish);
  };

  const handleConfirmDish = async (dish: Dish, payload: DishCustomizePayload, startRect?: Rect) => {
    if (handleRestrictedAction()) return;

    const selectedOptionIds: { id: number }[] = [];
    if (payload.variant?.id) selectedOptionIds.push({ id: Number(payload.variant.id) });
    payload.addons.forEach((addon) => selectedOptionIds.push({ id: Number(addon.id) }));
    payload.groups?.forEach((group) => group.options.forEach((opt) => selectedOptionIds.push({ id: Number(opt.id) })));

    const success = await addToCart(
      Number(dish.id),
      payload.quantity,
      selectedOptionIds.length > 0 ? selectedOptionIds : undefined,
    );

    if (success) {
      playUiSound("added");
      sileo.success({
        actionType: "cart_add",
        avatarUrl: dish.imageUrl,
        description: dish.name,
        dishOptions: [...(payload.variant ? [payload.variant.name] : []), ...payload.addons.map((a) => a.name)],
      });
      dishDrawer.current?.close();
      // Let the drawer start closing, then fly the dish photo into the cart
      if (startRect) setTimeout(() => void flyToCart({ start: startRect, imageUrl: dish.imageUrl }), 150);
    }
  };

  if (!restaurant) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <Text className="text-lg text-gray-600">Không tìm thấy quán</Text>
      </View>
    );
  }

  const isClosed = restaurant.status !== "OPEN";

  const tabsProps = { categories, spiedId, offset: tabsOffset, isPinned, onSelect: scrollToCategory };
  const tabs = (
    <View
      onLayout={(e) => {
        tabsY.value = e.nativeEvent.layout.y;
      }}
    >
      <RestaurantCategoryTabs {...tabsProps} />
    </View>
  );
  // Web `sticky top-[55px]`: right under the top bar
  const pinnedTabs = (
    <Animated.View
      className="absolute z-40"
      style={[
        { top: isTablet ? 0 : headerHeight - 1, left: isTablet ? wide.edge : 0, right: isTablet ? wide.edge : 0 },
        pinnedStyle,
      ]}
    >
      <RestaurantCategoryTabs {...tabsProps} isPinnedCopy />
    </Animated.View>
  );
  const menu = (
    <View
      className="mt-6"
      onLayout={(e) => {
        menuY.current = e.nativeEvent.layout.y;
        syncSectionTops();
      }}
    >
      <RestaurantMenu
        categories={categories}
        allDishes={apiDishes}
        cartItems={cartItems}
        isUpdating={isUpdating}
        onDishPress={handleDishPress}
        updateItemQuantity={updateItemQuantity}
        removeItem={removeItem}
        onSectionLayout={(id, y) => {
          sectionY.current[id] = y;
          syncSectionTops();
        }}
      />
    </View>
  );
  const shipping = {
    isLoading: isLoadingShipping,
    distance,
    baseFee,
    finalFee,
    hasFreeship,
    isOverDistance,
  };

  const widePage = (
    <View className="flex-1 flex-row" style={{ paddingTop: wide.top, paddingHorizontal: wide.side, gap: wide.gap }}>
      <View style={{ width: wide.left }}>
        <WideInfo
          restaurant={restaurant}
          avatarUrl={detail?.avatarUrl}
          shipping={shipping}
          onReviews={() => reviews.current?.open()}
        />
      </View>
      {/* Wider than the menu, or the shadows of the dishes would be cut off */}
      <View className="flex-1 overflow-hidden" style={{ marginHorizontal: -wide.edge }}>
        <Animated.ScrollView
          ref={scrollRef}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: wide.edge, paddingTop: HERO_TOP }}
        >
          <WideHero
            coverImageUrl={detail?.coverImageUrl}
            restaurantId={numericRestaurantId}
            isClosed={isClosed}
            isSaved={favorited}
            isSaving={isMutating}
            onToggleSaved={() => numericRestaurantId && toggleFavorite(numericRestaurantId, restaurant.name)}
          />
          {tabs}
          {menu}
        </Animated.ScrollView>
        {pinnedTabs}
      </View>
    </View>
  );

  const phonePage = (
    <>
      {/* Closed banner */}
      {isClosed && (
        <MotiView
          from={{ translateY: -80, opacity: 0 }}
          animate={{ translateY: 0, opacity: 1 }}
          className="absolute top-0 left-0 right-0 bg-red-600 z-[300] rounded-b-[30px] flex-row items-center justify-between px-4 pr-6"
          style={{ height: 72 + insets.top, paddingTop: insets.top }}
        >
          <Pressable
            onPress={goBack}
            className="w-10 h-10 rounded-full bg-white/20 items-center justify-center active:scale-90"
          >
            <ChevronLeft size={24} color="#fff" strokeWidth={3} />
          </Pressable>
          <View className="flex-row items-center gap-2.5">
            <Text className="text-[14px] font-bold uppercase tracking-tight text-white">Nhà hàng tạm đóng cửa</Text>
            <View className="w-8 h-8 rounded-xl bg-white/20 items-center justify-center">
              <Store size={18} color="#fff" strokeWidth={3} />
            </View>
          </View>
        </MotiView>
      )}

      {/* Collapsing top bar: fades in a solid bar with the title once scrolled */}
      <View
        className="absolute top-0 left-0 right-0 z-50"
        style={{ height: headerHeight, paddingTop: insets.top }}
        pointerEvents="box-none"
      >
        <Scrim to="b" from={black(0.45)} style={{ height: insets.top + 24, bottom: undefined }} />
        <Animated.View className="absolute inset-0 bg-[#F7F7F7]" style={barStyle} pointerEvents="none" />
        <View className="flex-1 flex-row items-center px-1" pointerEvents="none">
          <Animated.View className="w-10 h-10 items-center justify-center" style={barBackStyle}>
            <ArrowLeft size={24} color="#1A1A1A" />
          </Animated.View>
          <Animated.View className="flex-1 min-w-0 pr-10" style={barTitleStyle}>
            <Text
              numberOfLines={1}
              className="text-[22px] font-black uppercase text-[#1A1A1A] font-anton text-center"
              style={{ letterSpacing: -0.22 }}
            >
              {restaurant.name}
            </Text>
          </Animated.View>
        </View>
      </View>

      {/* Back: one touch target; the round button fades into the top bar's arrow */}
      {!isClosed && (
        <Pressable
          onPress={goBack}
          className="absolute left-0 z-[60] pl-4 pt-4 w-[60px] h-[60px] active:scale-95"
          style={{ top: insets.top }}
        >
          <Animated.View
            className="w-10 h-10 rounded-full bg-white/80 border border-gray-100 items-center justify-center"
            style={[{ boxShadow: "0 4px 6px rgba(0,0,0,0.1)" }, roundBackStyle]}
          >
            <ChevronLeft size={24} color="#1A1A1A" />
          </Animated.View>
        </Pressable>
      )}

      <Animated.ScrollView
        ref={scrollRef}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero + title block */}
        <View className="relative px-4 gap-6" style={{ paddingTop: HERO_SPACE + insets.top }}>
          <RestaurantHero
            coverImageUrl={detail?.coverImageUrl}
            restaurantName={restaurant.name}
            numericRestaurantId={numericRestaurantId}
            favorited={favorited}
            isMutating={isMutating}
            onToggleFavorite={toggleFavorite}
            status={restaurant.status}
          />

          <View className="z-10">
            <View className="flex-row gap-4 items-start">
              <RestaurantAvatar avatarUrl={detail?.avatarUrl} />
              <RestaurantHeader restaurant={restaurant}>
                <View className="flex-row items-center gap-2 mt-1">
                  <RestaurantRating rating={restaurant.rating} onPress={() => reviews.current?.open()} />
                  <RestaurantShipping {...shipping} />
                </View>
              </RestaurantHeader>
            </View>

            <View className="mt-3 -mx-4">
              <RestaurantVouchers restaurantId={numericRestaurantId} />
            </View>
          </View>
        </View>

        {tabs}
        {menu}
      </Animated.ScrollView>
      {pinnedTabs}
    </>
  );

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <PageStatusBar scrollY={scrollY} isAlways={isTablet ? true : isClosed ? false : null} />
      {isTablet ? widePage : phonePage}

      <DishCustomizeDrawer
        ref={dishDrawer}
        firstDish={isClosed ? undefined : firstDish}
        onConfirm={handleConfirmDish}
      />
      <ReviewsModal ref={reviews} restaurant={restaurant} />

      {!isClosed && <FloatingRestaurantCart restaurantId={restaurant.id} restaurantName={restaurant.name} />}

      <DistanceWarningModal
        isOpen={showWarning && !isClosed}
        onClose={() => setShowWarning(false)}
        maxDistance={maxDistance}
        currentDistance={distance || 0}
        currentAddress={selectedLocation?.address}
        onSelectLocation={() => {
          setShowWarning(false);
          setLocationPickerOpen(true);
        }}
      />
      <StoreClosedModal
        isOpen={showClosedModal}
        name={closedName}
        onClose={() => setShowClosedModal(false)}
        restaurantName={restaurant.name || ""}
      />
    </View>
  );
}
