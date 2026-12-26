import React, { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { Animated, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Easing } from "react-native-reanimated";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { OrderResponse } from "@repo/types";
import {
  DottedText,
  AnimatePresence,
  Check,
  ChevronRight,
  ClipboardList,
  MotiView,
  Star,
  X,
  Pressable,
  useOverlayClosing,
  useOverlayMoving,
  OverlayStill,
  useOverlayState,
} from "@repo/ui";
import { OrderDetailShimmer } from "@/components/shimmer";
import { DrawerHeader } from "@/components/ui/DrawerHeader";
import {
  AppModal,
  CancellationAlert,
  LogisticsInfo,
  OrderItemsList,
  OrderNotes,
  PaymentSummary,
  SafetyDisclaimer,
  ShimmerBox,
  useFade,
  useIdleReady,
  useIsTablet,
} from "@repo/app-ui";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";
import { useReview } from "../hooks/useReview";
import { OrderPlaces } from "./OrderPlaces";
import { ReviewLayer, type ReviewHandle } from "./order-review/ReviewLayer";

export interface OrderDetailHandle {
  open: (order: OrderResponse) => void;
}

const REVIEW_IN_MS = 280;

/**
 * History order detail: restaurant/driver carousel, items, route, payment and a review prompt. Keeps to itself whether
 * it is open: the list of orders behind it must not render for that.
 */
const OrderDetailDrawer = memo(
  forwardRef<OrderDetailHandle>(function OrderDetailDrawer(_, ref) {
    const [order, setOrder] = useState<OrderResponse | null>(null);
    const { name, isOpen, setIsOpen } = useOverlayState();
    const close = useCallback(() => setIsOpen(false), [setIsOpen]);
    useImperativeHandle(ref, () => ({
      open: (next) => {
        setOrder(next);
        setIsOpen(true);
      },
    }));
    useMobileBackHandler(isOpen, close);
    // The sheet with its skeleton waits off the screen, so that a tap only has to slide it in
    const isPrepared = useIdleReady(1500);
    const isTablet = useIsTablet();
    const router = useRouter();
    const review = useRef<ReviewHandle>(null);
    const openReview = useCallback(
      (reviewed: OrderResponse) => {
        if (isTablet) {
          router.push(`/orders/${reviewed.id}/review`);
          return close();
        }
        review.current?.open(reviewed);
        // It goes where nobody sees it: the page is on top of it by then
        setTimeout(close, REVIEW_IN_MS);
      },
      [close, isTablet, router],
    );
    return (
      <>
        <AppModal visible={isOpen} name={name} keepMounted={isPrepared} onClose={close} height="93%" isDrawer>
          <StagedOrderDetail order={order} onClose={close} onReview={openReview} />
        </AppModal>
        {isTablet ? null : <ReviewLayer ref={review} />}
      </>
    );
  }),
);

export default OrderDetailDrawer;

const SKELETON = (
  <OverlayStill>
    <OrderDetailShimmer />
  </OverlayStill>
);

/** After the tap. The first part is a lot of views, which hold up the screen for a moment: the sheet has stopped then. */
const STAGES_MS = [800, 1250, 1600];

/**
 * What the sheet shows, one thing after the other: the skeleton while it slides, then the top of the order, the rest
 * of it, and at last the review prompt. All of that at once would make the slide stutter.
 */
function useStages() {
  const isClosing = useOverlayClosing();
  const isMoving = useOverlayMoving();
  const [stage, setStage] = useState(0);
  useEffect(() => {
    if (isClosing) return;
    const timers = STAGES_MS.map((ms, i) => setTimeout(() => setStage(i + 1), ms));
    return () => timers.forEach(clearTimeout);
  }, [isClosing]);
  // Back to the skeleton once it is out of sight
  const isAway = isClosing && !isMoving;
  useEffect(() => {
    if (isAway) setStage(0);
  }, [isAway]);
  return { isLoading: stage < 1, hasRest: stage > 1, showReviewPrompt: stage > 2 };
}

interface OrderDetailProps {
  order: OrderResponse | null;
  onClose: () => void;
  onReview: (order: OrderResponse) => void;
}

/** Follows the sheet, so that the order itself only renders when there is more of it to show. */
const StagedOrderDetail = memo(function StagedOrderDetail(props: OrderDetailProps) {
  return <OrderDetail {...props} {...useStages()} />;
});

const OrderDetail = memo(function OrderDetail({
  order,
  onClose,
  onReview,
  isLoading,
  hasRest,
  showReviewPrompt,
}: OrderDetailProps & ReturnType<typeof useStages>) {
  const insets = useSafeAreaInsets();
  const isTablet = useIsTablet();
  const { width } = useWindowDimensions();
  const side = width >= 1000 ? 64 : 24;
  // Stays until the order has been drawn under it, or the sheet would be blank for a moment
  const skeleton = useFade(isLoading, 200);

  const restaurant = order?.restaurant;
  const driver = order?.driver;

  const {
    isRestaurantReviewed,
    isDriverReviewed,
    isLoading: isReviewLoading,
  } = useReview(order?.id ?? 0, restaurant?.imageUrl, driver?.avatarUrl);
  const reviewedBoth = isRestaurantReviewed && isDriverReviewed;

  // Built once for each order, not again with every stage
  const top = useMemo(
    () =>
      order && (
        <>
          {order.orderStatus === "CANCELLED" && <CancellationAlert reason={order.cancellationReason} />}
          <OrderPlaces order={order} onLeave={onClose} />
          <OrderItemsList order={order} />
        </>
      ),
    [order, onClose],
  );
  const rest = useMemo(
    () =>
      order && (
        <>
          <LogisticsInfo order={order} />
          <PaymentSummary order={order} />
        </>
      ),
    [order],
  );

  const reviewText =
    !isRestaurantReviewed && !isDriverReviewed
      ? "How was your experience?"
      : !isRestaurantReviewed
        ? "How was the store?"
        : !isDriverReviewed
          ? "How was the driver?"
          : "";

  const goReview = () => order && onReview(order);

  if (isTablet)
    return (
      <>
        <DrawerHeader
          icon={ClipboardList}
          title="Order details"
          subtitle={`Order ID: #${order?.id ?? ""}`}
          onClose={onClose}
        >
          {showReviewPrompt && order?.orderStatus === "DELIVERED" && !isReviewLoading ? (
            <Pressable
              onPress={goReview}
              className="h-12 flex-row items-center gap-2.5 rounded-[20px] bg-lime-600 pl-2 pr-4 active:scale-95"
              style={{ boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)" }}
            >
              <View className="h-8 w-8 items-center justify-center rounded-xl bg-white/25">
                {reviewedBoth ? (
                  <Check size={16} color="#fff" strokeWidth={3} />
                ) : (
                  <Star size={16} color="#fff" fill="#fff" />
                )}
              </View>
              <Text className="text-sm font-bold tracking-tight text-white">
                {reviewedBoth ? "View your review" : reviewText}
              </Text>
              <ChevronRight size={14} color="rgba(255,255,255,0.6)" strokeWidth={3} />
            </Pressable>
          ) : null}
        </DrawerHeader>
        <View className="flex-1 flex-row">
          <ScrollView
            className="bg-white"
            style={{ flex: 62 }}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ padding: 20, paddingLeft: side, paddingBottom: insets.bottom + 48, gap: 20 }}
          >
            {isLoading || !order ? (
              SKELETON
            ) : (
              <>
                {top}
                <SafetyDisclaimer />
              </>
            )}
          </ScrollView>
          <ScrollView
            style={{ flex: 38 }}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ padding: 20, paddingRight: side, paddingBottom: insets.bottom + 48, gap: 20 }}
          >
            {hasRest && order ? (
              <>
                {rest}
                {order.specialInstructions ? <OrderNotes notes={order.specialInstructions} /> : null}
              </>
            ) : (
              <>
                <ShimmerBox className="h-56 rounded-[32px]" />
                <ShimmerBox className="h-56 rounded-[32px]" />
              </>
            )}
          </ScrollView>
        </View>
      </>
    );
  return (
    <>
      <View className="bg-[#F8F9FA] px-6 py-5 border-b border-gray-100 flex-row items-center justify-between">
        <View>
          <Text className="text-2xl font-anton font-bold text-[#1A1A1A] leading-[30px] uppercase">ORDER DETAILS</Text>
          <Text className="text-gray-500 text-xs font-semibold mt-0.5">Order ID: #{order?.id}</Text>
        </View>
        <Pressable
          onPress={onClose}
          className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center active:scale-95"
          style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.1)" }}
        >
          <X size={20} color="#4B5563" />
        </Pressable>
      </View>

      <AnimatePresence>
        {!isLoading && order?.orderStatus === "DELIVERED" && showReviewPrompt && !isReviewLoading && !reviewedBoth && (
          <MotiView
            key="review-prompt"
            from={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 82 }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ type: "timing", duration: 500, easing: Easing.bezier(0.33, 1, 0.68, 1) }}
            className="overflow-hidden border-b border-gray-100/50 bg-[#F8F9FA] px-4 justify-center"
          >
            <Pressable onPress={goReview} className="items-center gap-0.5 active:scale-95">
              <Text className="text-[17px] tracking-tight font-bold text-[#1A1A1A]">{reviewText}</Text>
              <View className="flex-row items-center gap-1">
                <DottedText className="text-[13px] font-bold text-lime-600" dotsClassName="border-lime-600">
                  Share your experience now
                </DottedText>
                <ChevronRight size={16} color="#65A30D" strokeWidth={3} />
              </View>
            </Pressable>
          </MotiView>
        )}
      </AnimatePresence>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 12, paddingBottom: insets.bottom + 80, gap: 12 }}
        showsVerticalScrollIndicator={false}
      >
        {!isLoading && order && (
          <View className="gap-3">
            {top}
            {hasRest && (
              <>
                {rest}
                <View className="gap-6 mt-4">
                  {order.specialInstructions ? <OrderNotes notes={order.specialInstructions} /> : null}
                  {reviewedBoth && showReviewPrompt && !isReviewLoading && (
                    <Pressable onPress={goReview} className="items-center gap-0.5 active:scale-95">
                      <Text className="text-[17px] tracking-tight font-bold text-[#1A1A1A]">
                        Thank you for your review!
                      </Text>
                      <View className="flex-row items-center gap-1">
                        <Text className="text-[13px] font-bold text-lime-600 border-b-2 border-dashed border-lime-500/40">
                          View your review
                        </Text>
                        <ChevronRight size={16} color="#65A30D" strokeWidth={3} />
                      </View>
                    </Pressable>
                  )}
                  <SafetyDisclaimer />
                </View>
              </>
            )}
          </View>
        )}
        {!hasRest && (
          <Animated.View
            pointerEvents="none"
            style={[styles.skeleton, !isLoading && styles.leaving, { opacity: skeleton }]}
          >
            {SKELETON}
          </Animated.View>
        )}
      </ScrollView>
    </>
  );
});

const styles = StyleSheet.create({
  skeleton: { backgroundColor: "#F8F9FA" },
  /** Over the order, inside the padding of the list. */
  leaving: { position: "absolute", top: 12, left: 12, right: 12 },
});
