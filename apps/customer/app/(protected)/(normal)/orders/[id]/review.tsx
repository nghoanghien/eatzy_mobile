import React, { useEffect, useState, type ReactNode } from "react";
import { Text, View, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, MotiView, Store, Truck, useKeyboardInset, useLoading, Pressable } from "@repo/ui";
import { GlassBar, PullToRefresh, useIsTablet, usePageSide } from "@repo/app-ui";
import { ReviewCard } from "@/features/orders/components/order-review/ReviewCard";
import { ReviewShimmer } from "@/features/orders/components/order-review/ReviewShimmer";
import { useOrderDetail } from "@/features/orders/hooks/useOrderDetail";
import { useReview } from "@/features/orders/hooks/useReview";
import { useGoBack } from "@/hooks/useGoBack";

type Tab = "restaurant" | "driver";

const PAGE_PADDING = 12;
/** Space between the two cards while they slide. */
const CARD_GAP = 40;
/** Free space under the card, which the keyboard may cover. */
const SPACE_BELOW_CARD = 155;
const HEADER_TIMING = { duration: 300, easing: Easing.inOut(Easing.ease) };

/**
 * The two cards side by side, sliding to the selected one. Its own component so that the position
 * starts from the tab chosen while the reviews were loading.
 */
function CardSlider({ index, cardWidth, children }: { index: number; cardWidth: number; children: ReactNode }) {
  const slide = useSharedValue(index);
  useEffect(() => {
    slide.value = withSpring(index, { stiffness: 280, damping: 32 });
  }, [index, slide]);
  const slideStyle = useAnimatedStyle(
    () => ({ transform: [{ translateX: -slide.value * (cardWidth + CARD_GAP) }] }),
    [cardWidth],
  );
  return (
    <Animated.View className="flex-row items-center" style={[{ gap: CARD_GAP }, slideStyle]}>
      {children}
    </Animated.View>
  );
}

export default function OrderReviewPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { hide } = useLoading();
  const orderId = Number(id);

  const [activeTab, setActiveTab] = useState<Tab>("restaurant");
  const { order, isLoading: isOrderLoading, fetchOrder } = useOrderDetail();

  useEffect(() => {
    hide();
    if (orderId) void fetchOrder(orderId);
  }, [orderId, fetchOrder, hide]);

  const restaurant = order?.restaurant;
  const driver = order?.driver;

  const {
    restaurantReview,
    driverReview,
    isLoading: isReviewsLoading,
    isRestaurantReviewed,
    isDriverReviewed,
    handleReviewRestaurant,
    handleReviewDriver,
    isSubmitting,
  } = useReview(orderId, restaurant?.imageUrl, driver?.avatarUrl);

  const [restaurantRating, setRestaurantRating] = useState(0);
  const [restaurantComment, setRestaurantComment] = useState("");
  const [driverRating, setDriverRating] = useState(0);
  const [driverComment, setDriverComment] = useState("");

  // Show previously submitted reviews
  useEffect(() => {
    if (restaurantReview) {
      setRestaurantRating(restaurantReview.rating);
      setRestaurantComment(restaurantReview.comment || "");
    }
    if (driverReview) {
      setDriverRating(driverReview.rating);
      setDriverComment(driverReview.comment || "");
    }
  }, [restaurantReview, driverReview]);

  // Jump to whichever side is still missing a review
  useEffect(() => {
    if (isReviewsLoading) return;
    if (isRestaurantReviewed && !isDriverReviewed) setActiveTab("driver");
    else if (!isRestaurantReviewed && isDriverReviewed) setActiveTab("restaurant");
  }, [isRestaurantReviewed, isDriverReviewed, isReviewsLoading]);

  const isLoading = isOrderLoading || isReviewsLoading || !order;

  const isTablet = useIsTablet();
  const side = usePageSide(1000, PAGE_PADDING);
  const cardWidth = width - PAGE_PADDING * 2;
  const cardStyle = isTablet ? { flex: 1 } : { width: cardWidth };
  const cards = [
    <View key="restaurant" style={cardStyle}>
      <ReviewCard
        variant="restaurant"
        name={restaurant?.name ?? ""}
        imageUrl={restaurant?.imageUrl}
        isReviewed={isRestaurantReviewed}
        rating={restaurantRating}
        setRating={setRestaurantRating}
        comment={restaurantComment}
        setComment={setRestaurantComment}
        onSubmit={handleReviewRestaurant}
        isSubmitting={isSubmitting}
      />
    </View>,
    <View key="driver" style={cardStyle}>
      <ReviewCard
        variant="driver"
        name={driver?.name ?? ""}
        licensePlate={driver?.vehicleLicensePlate}
        imageUrl={driver?.avatarUrl}
        isReviewed={isDriverReviewed}
        rating={driverRating}
        setRating={setDriverRating}
        comment={driverComment}
        setComment={setDriverComment}
        onSubmit={handleReviewDriver}
        isSubmitting={isSubmitting}
        unavailable={!driver}
      />
    </View>,
  ];

  // The header fades out while scrolling down and comes back when scrolling up
  const headerHidden = useSharedValue(0);
  const lastY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    const y = e.contentOffset.y;
    if (Math.abs(y - lastY.value) < 4) return;
    headerHidden.value = withTiming(y > lastY.value && y > 20 ? 1 : 0, HEADER_TIMING);
    lastY.value = y;
  });

  // Lift the form above the keyboard while typing
  const keyboard = useKeyboardInset();
  const liftStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.min(0, keyboard.height.value + SPACE_BELOW_CARD) }],
  }));

  const headerStyle = useAnimatedStyle(() => ({
    opacity: 1 - headerHidden.value,
    transform: [{ translateY: -20 * headerHidden.value }, { scale: 1 - 0.05 * headerHidden.value }],
  }));

  const tabs: { id: Tab; label: string; icon: typeof Store }[] = [
    { id: "restaurant", label: "Cửa hàng", icon: Store },
    { id: "driver", label: "Tài xế", icon: Truck },
  ];

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <Animated.ScrollView
        className="flex-1"
        style={liftStyle}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: side, paddingTop: insets.top, paddingBottom: 100 }}
        refreshControl={
          <PullToRefresh
            onRefresh={async () => {
              if (orderId) await fetchOrder(orderId);
            }}
            pullText="Kéo để làm mới"
            releaseText="Thả tay để làm mới"
          />
        }
      >
        <Animated.View className="flex-row items-center gap-4 pt-3 pb-2" style={headerStyle}>
          <Pressable
            onPress={goBack}
            className="w-10 h-10 rounded-full bg-white border border-gray-100 items-center justify-center active:scale-90"
            style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
          >
            <ArrowLeft size={20} color="#374151" />
          </Pressable>
          <View className="flex-1">
            <Text
              className="text-[32px] font-bold text-[#1A1A1A] uppercase font-anton"
              style={{ lineHeight: 40, letterSpacing: -0.32 }}
            >
              Rate Your Experience
            </Text>
            <Text className="text-sm font-medium text-gray-500 mt-1">
              {order ? `Share your feedback about #${order.id}` : "Loading order details..."}
            </Text>
          </View>
        </Animated.View>

        <View className="mt-6 justify-center" style={{ minHeight: height - 250 - insets.top }}>
          {isTablet ? (
            // Room for both of them at once
            <View className="flex-row items-start gap-4">
              {isLoading
                ? (["restaurant", "driver"] as const).map((variant) => (
                    <View key={variant} className="flex-1">
                      <ReviewShimmer variant={variant} />
                    </View>
                  ))
                : cards}
            </View>
          ) : isLoading ? (
            <ReviewShimmer variant={activeTab} />
          ) : (
            <CardSlider index={activeTab === "driver" ? 1 : 0} cardWidth={cardWidth}>
              {cards}
            </CardSlider>
          )}
        </View>
      </Animated.ScrollView>

      {/* Bottom switcher (BottomNav style) */}
      {isTablet ? null : (
        <View
          className="absolute left-0 right-0 items-center px-4"
          style={{ bottom: Math.max(insets.bottom, 8) }}
          pointerEvents="box-none"
        >
          <MotiView from={{ translateY: 50, opacity: 0 }} animate={{ translateY: 0, opacity: 1 }}>
            <GlassBar
              className="flex-row items-center justify-center gap-1.5 px-3 py-3"
              tint="rgba(255,255,255,0.4)"
              fallbackColor="rgba(247,247,247,0.6)"
            >
              {tabs.map((t) => {
                const active = activeTab === t.id;
                const Icon = t.icon;
                return (
                  <Pressable
                    key={t.id}
                    sound="tap"
                    onPress={() => setActiveTab(t.id)}
                    className="items-center justify-center h-[60px] min-w-[64px] active:scale-95"
                  >
                    <MotiView
                      animate={{ scale: active ? 1.1 : 1 }}
                      className={`w-12 h-12 rounded-full items-center justify-center ${active ? "bg-black" : ""}`}
                    >
                      <Icon size={24} strokeWidth={2.5} color={active ? "#fff" : "#9CA3AF"} />
                    </MotiView>
                    <Text className="text-[10px] font-bold text-gray-400" style={{ marginTop: active ? 4 : -5 }}>
                      {t.label}
                    </Text>
                  </Pressable>
                );
              })}
            </GlassBar>
          </MotiView>
        </View>
      )}
    </View>
  );
}
