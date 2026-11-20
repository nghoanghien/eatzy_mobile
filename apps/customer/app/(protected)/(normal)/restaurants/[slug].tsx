import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Dish, MenuCategory } from "@repo/types";
import { ArrowLeft, ChevronLeft, MotiView, Store, useLoading } from "@repo/ui";
import { useRestaurantCart } from "@/features/cart/hooks/useCart";
import DishCustomizeDrawer, { type DishCustomizePayload } from "@/features/cart/components/DishCustomizeDrawer";
import FloatingRestaurantCart from "@/features/cart/components/FloatingRestaurantCart";
import DistanceWarningModal from "@/features/checkout/components/DistanceWarningModal";
import { useDeliveryDistanceValidator } from "@/features/checkout/hooks/useDeliveryDistanceValidator";
import { useFavorites } from "@/features/favorites/hooks/useFavorites";
import { useRestaurantWithMenu } from "@/features/restaurant";
import { RestaurantAvatar, RestaurantHero } from "@/features/restaurant/components/RestaurantHero";
import { RestaurantHeader, RestaurantRating, RestaurantShipping } from "@/features/restaurant/components/RestaurantInfo";
import { RestaurantCategoryTabs, RestaurantMenu } from "@/features/restaurant/components/RestaurantMenu";
import { RestaurantVouchers } from "@/features/restaurant/components/RestaurantVouchers";
import { ReviewsModal } from "@/features/restaurant/components/ReviewsModal";
import StoreClosedModal from "@/features/restaurant/components/StoreClosedModal";
import { useRestaurantShippingInfo } from "@/features/restaurant/hooks/useRestaurantShippingInfo";
import { useUIStore } from "@/store/uiStore";
import { sileo } from "@/components/DynamicIslandToast";
import { flyToCart, type Rect } from "@/components/fly/flyToCart";

const TOP_BAR_HEIGHT = 56;

function DetailShimmer() {
  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <View className="h-[160px] bg-gray-200" />
      <View className="px-4 -mt-10 flex-row gap-4">
        <View className="w-[120px] h-[120px] rounded-[30px] bg-gray-300 border-4 border-white" />
        <View className="flex-1 gap-2 pt-12">
          <View className="h-6 w-3/4 rounded-lg bg-gray-200" />
          <View className="h-4 w-1/2 rounded-lg bg-gray-200" />
        </View>
      </View>
      <View className="flex-row flex-wrap px-2 mt-8" style={{ gap: 6 }}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={{ width: "49%", aspectRatio: 4 / 5 }} className="rounded-[28px] bg-gray-200" />
        ))}
      </View>
    </View>
  );
}

export default function RestaurantDetailPage() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { hide } = useLoading();
  const setLocationPickerOpen = useUIStore((s) => s.setLocationPickerOpen);

  const { restaurant, categories: apiCategories, dishes: apiDishes, isLoading, detail } = useRestaurantWithMenu(slug);

  // Sorted categories, skipping empty ones
  const categories: MenuCategory[] = useMemo(() => {
    const sorted = [...(apiCategories || [])].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
    return sorted.filter((cat) => apiDishes?.some((dish) => dish.menuCategoryId === cat.id));
  }, [apiCategories, apiDishes]);

  // Dismiss the global "opening restaurant" loader once data is in
  useEffect(() => {
    if (isLoading) return;
    const timer = setTimeout(hide, 1000);
    return () => clearTimeout(timer);
  }, [hide, isLoading]);

  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  useEffect(() => {
    if (!activeCategoryId && categories.length > 0) setActiveCategoryId(categories[0].id);
  }, [categories, activeCategoryId]);

  const numericRestaurantId = restaurant ? Number(restaurant.id) : null;
  const { addToCart, cartItems, updateItemQuantity, removeItem, isUpdating } = useRestaurantCart(numericRestaurantId);
  const { isFavorite, toggleFavorite, isMutating } = useFavorites();
  const favorited = numericRestaurantId ? isFavorite(numericRestaurantId) : false;

  const { baseFee, finalFee, distance, hasFreeship, isLoading: isLoadingShipping, selectedLocation } =
    useRestaurantShippingInfo(numericRestaurantId);
  const { showWarning, setShowWarning, handleRestrictedAction, maxDistance, isOverDistance } =
    useDeliveryDistanceValidator(distance);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerDish, setDrawerDish] = useState<Dish | null>(null);
  const [isReviewsOpen, setIsReviewsOpen] = useState(false);
  const [showClosedModal, setShowClosedModal] = useState(false);

  // Closed store takes priority over the distance warning
  useEffect(() => {
    if (!isLoading && restaurant && restaurant.status !== "OPEN") {
      setShowClosedModal(true);
      if (showWarning) setShowWarning(false);
    }
  }, [restaurant?.status, isLoading]); // eslint-disable-line react-hooks/exhaustive-deps

  // ----- Scroll spy & jump-to-category -----
  const scrollRef = useRef<ScrollView>(null);
  const [scrollY, setScrollY] = useState(0);
  const menuY = useRef(0);
  const sectionY = useRef<Record<string, number>>({});
  const TABS_HEIGHT = 60;

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = e.nativeEvent.contentOffset.y;
      setScrollY(y);
      // Active category = last section whose top passed the sticky header
      const probe = y + TOP_BAR_HEIGHT + insets.top + TABS_HEIGHT + 40 - menuY.current;
      let current: string | null = null;
      for (const c of categories) {
        const top = sectionY.current[c.id];
        if (top !== undefined && top <= probe) current = c.id;
      }
      if (current) setActiveCategoryId((prev) => (prev !== current ? current : prev));
    },
    [categories, insets.top]
  );

  const scrollToCategory = (id: string) => {
    const top = sectionY.current[id];
    if (top === undefined) return;
    setActiveCategoryId(id);
    scrollRef.current?.scrollTo({ y: menuY.current + top - TABS_HEIGHT - TOP_BAR_HEIGHT - insets.top + 8, animated: true });
  };

  const handleDishPress = (dish: Dish) => {
    if (restaurant?.status !== "OPEN") {
      sileo.error({ actionType: "store_closed", description: restaurant?.name });
      return;
    }
    setDrawerDish(dish);
    setDrawerOpen(true);
  };

  const handleConfirmDish = async (payload: DishCustomizePayload, startRect?: Rect) => {
    if (!drawerDish || !restaurant) return;
    if (handleRestrictedAction()) return;

    const selectedOptionIds: { id: number }[] = [];
    if (payload.variant?.id) selectedOptionIds.push({ id: Number(payload.variant.id) });
    payload.addons.forEach((addon) => selectedOptionIds.push({ id: Number(addon.id) }));
    payload.groups?.forEach((group) => group.options.forEach((opt) => selectedOptionIds.push({ id: Number(opt.id) })));

    const success = await addToCart(
      Number(drawerDish.id),
      payload.quantity,
      selectedOptionIds.length > 0 ? selectedOptionIds : undefined
    );

    if (success) {
      sileo.success({
        actionType: "cart_add",
        avatarUrl: drawerDish.imageUrl,
        description: drawerDish.name,
        dishOptions: [...(payload.variant ? [payload.variant.name] : []), ...payload.addons.map((a) => a.name)],
      });
      setDrawerOpen(false);
      // Let the drawer start closing, then fly the dish photo into the cart
      if (startRect) setTimeout(() => void flyToCart({ start: startRect, imageUrl: drawerDish.imageUrl }), 150);
    }
  };

  if (isLoading) return <DetailShimmer />;

  if (!restaurant) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <Text className="text-lg text-gray-600">Không tìm thấy quán</Text>
      </View>
    );
  }

  const isClosed = restaurant.status !== "OPEN";

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      {/* Closed banner */}
      {isClosed && (
        <MotiView
          from={{ translateY: -80, opacity: 0 }}
          animate={{ translateY: 0, opacity: 1 }}
          className="absolute top-0 left-0 right-0 bg-red-600 z-[300] rounded-b-[30px] flex-row items-center justify-between px-4 pr-6"
          style={{ height: 72 + insets.top, paddingTop: insets.top }}
        >
          <Pressable onPress={() => router.back()} className="w-10 h-10 rounded-full bg-white/20 items-center justify-center active:scale-90">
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
        style={{ height: TOP_BAR_HEIGHT + insets.top, paddingTop: insets.top }}
        pointerEvents="box-none"
      >
        <View className="absolute inset-0 bg-[#F7F7F7]" style={{ opacity: Math.min(scrollY / 100, 1) }} pointerEvents="none" />
        <View className="flex-1 flex-row items-center px-1">
          <Pressable
            onPress={() => router.back()}
            className="w-10 h-10 items-center justify-center"
            style={{ opacity: Math.min(1, scrollY / 50) }}
            pointerEvents={scrollY > 0 ? "auto" : "none"}
          >
            <ArrowLeft size={24} color="#1A1A1A" />
          </Pressable>
          <View className="flex-1 min-w-0 pr-10" style={{ opacity: Math.max(0, (scrollY - 50) / 50) }} pointerEvents="none">
            <Text numberOfLines={1} className="text-[22px] font-black uppercase text-[#1A1A1A] font-anton text-center">
              {restaurant.name}
            </Text>
          </View>
        </View>
      </View>

      {/* Round back button over the hero (fades out on scroll) */}
      {!isClosed && (
        <Pressable
          onPress={() => router.back()}
          className="absolute left-4 z-[60] w-10 h-10 rounded-full bg-white/80 border border-gray-100 items-center justify-center active:scale-95"
          style={{ top: insets.top + 16, opacity: Math.max(0, 1 - scrollY / 50) }}
          pointerEvents={scrollY < 100 ? "auto" : "none"}
        >
          <ChevronLeft size={24} color="#1A1A1A" />
        </Pressable>
      )}

      <ScrollView
        ref={scrollRef}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        stickyHeaderIndices={[1]}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        {/* 0: hero + title block */}
        <View className="relative px-4 gap-6" style={{ paddingTop: 60 }}>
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
                  <RestaurantRating rating={restaurant.rating} onPress={() => setIsReviewsOpen(true)} />
                  <RestaurantShipping
                    isLoading={isLoadingShipping}
                    distance={distance}
                    baseFee={baseFee}
                    finalFee={finalFee}
                    hasFreeship={hasFreeship}
                    isOverDistance={isOverDistance}
                  />
                </View>
              </RestaurantHeader>
            </View>

            <View className="mt-3 -mx-4">
              <RestaurantVouchers restaurantId={numericRestaurantId} />
            </View>
          </View>
        </View>

        {/* 1: sticky category tabs */}
        <View style={{ paddingTop: insets.top + TOP_BAR_HEIGHT - 4, marginTop: -(insets.top + TOP_BAR_HEIGHT - 4), backgroundColor: "#F7F7F7" }}>
          <RestaurantCategoryTabs categories={categories} activeCategoryId={activeCategoryId} onSelect={scrollToCategory} />
        </View>

        {/* 2: menu */}
        <View
          className="mt-6"
          onLayout={(e) => {
            menuY.current = e.nativeEvent.layout.y;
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
            }}
          />
        </View>
      </ScrollView>

      <DishCustomizeDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} dish={drawerDish} onConfirm={handleConfirmDish} />
      <ReviewsModal restaurant={restaurant} isOpen={isReviewsOpen} onClose={() => setIsReviewsOpen(false)} />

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
      <StoreClosedModal isOpen={showClosedModal} onClose={() => setShowClosedModal(false)} restaurantName={restaurant.name || ""} />
    </View>
  );
}
