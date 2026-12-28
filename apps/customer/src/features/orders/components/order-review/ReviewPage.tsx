import React, { useEffect, useMemo, useState, type ReactNode } from "react";
import { Animated as NativeAnimated, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { OrderResponse } from "@repo/types";
import { KeyboardRoom, MotiView, Store, Truck, Pressable } from "@repo/ui";
import { PageTitle } from "@/components/ui/PageTitle";
import { useHeaderSpace } from "@/shared/tablet";
import { BackdropSource, GlassBar, PullToRefresh, useFade, useIsTablet, usePageSide } from "@repo/app-ui";
import { createChoice, useChoice, type Choice } from "@/shared/selection";
import { useReview } from "../../hooks/useReview";
import { ReviewCard } from "./ReviewCard";
import { ReviewShimmer } from "./ReviewShimmer";

type Tab = "restaurant" | "driver";

const PAGE_PADDING = 12;
/** Space between the two cards while they slide. */
const CARD_GAP = 40;
/** Free space under the card, which the keyboard may cover. */
const SPACE_BELOW_CARD = 155;
const HEADER_TIMING = { duration: 300, easing: Easing.inOut(Easing.ease) };

const CARD_SPRING = { stiffness: 280, damping: 32, mass: 1, useNativeDriver: true };
const placeOf = (tab: Tab) => (tab === "driver" ? 1 : 0);

/**
 * The two cards side by side, sliding to the selected one. Its own component so that the position
 * starts from the tab chosen while the reviews were loading. It moves on the tap itself, on the native driver: neither
 * the cards nor this have to render for it.
 */
function CardSlider({ tab, cardWidth, children }: { tab: Choice<Tab>; cardWidth: number; children: ReactNode }) {
  const [place] = useState(() => new NativeAnimated.Value(placeOf(tab.get())));
  useEffect(
    () => tab.subscribe(() => NativeAnimated.spring(place, { ...CARD_SPRING, toValue: placeOf(tab.get()) }).start()),
    [place, tab],
  );
  const slide = useMemo(
    () => ({
      transform: [{ translateX: place.interpolate({ inputRange: [0, 1], outputRange: [0, -(cardWidth + CARD_GAP)] }) }],
    }),
    [cardWidth, place],
  );
  return (
    // Nothing but the slide on the view that moves: any other change would also send the place it had before
    <NativeAnimated.View style={slide}>
      <View className="flex-row items-center" style={{ gap: CARD_GAP }}>
        {children}
      </View>
    </NativeAnimated.View>
  );
}

const TABS: { id: Tab; label: string; icon: typeof Store }[] = [
  { id: "restaurant", label: "Cửa hàng", icon: Store },
  { id: "driver", label: "Tài xế", icon: Truck },
];

/** Looks like the bar at the bottom of the app. */
function Switcher({ tab }: { tab: Choice<Tab> }) {
  const activeTab = useChoice(tab);
  return (
    <GlassBar
      className="flex-row items-center justify-center gap-1.5 px-3 py-3"
      tint="rgba(255,255,255,0.4)"
      fallbackColor="rgba(247,247,247,0.6)"
    >
      {TABS.map((t) => {
        const active = activeTab === t.id;
        const Icon = t.icon;
        return (
          <Pressable
            key={t.id}
            sound="tap"
            onPress={() => tab.set(t.id)}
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
  );
}

const ShimmerOfTab = ({ tab }: { tab: Choice<Tab> }) => <ReviewShimmer variant={useChoice(tab)} />;

const LEAVE_MS = 200;

/** The shapes of the cards. They stay until those have been drawn under them, or the page would be blank for a moment. */
function Shapes({ isOn, side, children }: { isOn: boolean; side: number; children: ReactNode }) {
  const opacity = useFade(isOn, LEAVE_MS);
  const [isThere, setIsThere] = useState(isOn);
  useEffect(() => {
    if (isOn) return setIsThere(true);
    const timer = setTimeout(() => setIsThere(false), LEAVE_MS + 50);
    return () => clearTimeout(timer);
  }, [isOn]);
  if (!isOn && !isThere) return null;
  return (
    <NativeAnimated.View pointerEvents="none" style={[styles.shapes, { left: side, right: side, opacity }]}>
      {children}
    </NativeAnimated.View>
  );
}

const styles = StyleSheet.create({ shapes: { position: "absolute", top: 0, bottom: 0, justifyContent: "center" } });

interface ReviewPageProps {
  order: OrderResponse | null;
  /** Until then only the title and the shapes of the cards are there, which answer the tap: the cards would hold it up. */
  isBuilt: boolean;
  onBack: () => void;
  onRefresh: () => Promise<void>;
}

/** What the customer thinks of the restaurant and the driver of an order. */
export function ReviewPage({ order, isBuilt, onBack, onRefresh }: ReviewPageProps) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const orderId = order?.id ?? 0;

  const [tab] = useState(() => createChoice<Tab>("restaurant"));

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

  // The page is there before it gets its order, and for the next one as well
  useEffect(() => {
    tab.set("restaurant");
    setRestaurantRating(0);
    setRestaurantComment("");
    setDriverRating(0);
    setDriverComment("");
  }, [orderId, tab]);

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
    if (isRestaurantReviewed && !isDriverReviewed) tab.set("driver");
    else if (!isRestaurantReviewed && isDriverReviewed) tab.set("restaurant");
  }, [orderId, isRestaurantReviewed, isDriverReviewed, isReviewsLoading, tab]);

  const isLoading = !isBuilt || isReviewsLoading || !order;

  const isTablet = useIsTablet();
  const headerSpace = useHeaderSpace();
  const side = usePageSide(1040, PAGE_PADDING);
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

  const headerStyle = useAnimatedStyle(() => ({
    opacity: 1 - headerHidden.value,
    transform: [{ translateY: -20 * headerHidden.value }, { scale: 1 - 0.05 * headerHidden.value }],
  }));

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      {/* Of its own: over the history, the glass of the switcher would show that */}
      <BackdropSource>
        {/* Keeps the field above the keyboard while typing */}
        <KeyboardRoom margin={24} below={SPACE_BELOW_CARD}>
          <Animated.ScrollView
            className="flex-1"
            onScroll={onScroll}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingTop: insets.top + headerSpace, paddingBottom: 100 }}
            refreshControl={
              <PullToRefresh onRefresh={onRefresh} pullText="Kéo để làm mới" releaseText="Thả tay để làm mới" />
            }
          >
            <Animated.View className="pb-2" style={headerStyle}>
              <PageTitle
                title="Rate Your Experience"
                subtitle={order ? `Share your feedback about #${order.id}` : "Loading order details..."}
                onBack={onBack}
              />
            </Animated.View>

            <View
              className="mt-6 justify-center"
              style={{ paddingHorizontal: side, minHeight: height - 250 - headerSpace - insets.top }}
            >
              {isLoading ? null : isTablet ? (
                // Room for both of them at once
                <View className="flex-row items-start gap-6">{cards}</View>
              ) : (
                <CardSlider tab={tab} cardWidth={cardWidth}>
                  {cards}
                </CardSlider>
              )}
              <Shapes isOn={isLoading} side={side}>
                {isTablet ? (
                  <View className="flex-row items-start gap-6">
                    {(["restaurant", "driver"] as const).map((variant) => (
                      <View key={variant} className="flex-1">
                        <ReviewShimmer variant={variant} />
                      </View>
                    ))}
                  </View>
                ) : (
                  <ShimmerOfTab tab={tab} />
                )}
              </Shapes>
            </View>
          </Animated.ScrollView>
        </KeyboardRoom>
      </BackdropSource>

      {/* Bottom switcher (BottomNav style) */}
      {isTablet || !isBuilt ? null : (
        <View
          className="absolute left-0 right-0 items-center px-4"
          style={{ bottom: Math.max(insets.bottom, 8) }}
          pointerEvents="box-none"
        >
          <MotiView from={{ translateY: 50, opacity: 0 }} animate={{ translateY: 0, opacity: 1 }}>
            <Switcher tab={tab} />
          </MotiView>
        </View>
      )}
    </View>
  );
}
