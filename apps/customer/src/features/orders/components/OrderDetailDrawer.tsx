import React, { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useMemo, useState } from "react";
import { Animated, ScrollView, StyleSheet, Text, View } from "react-native";
import { Easing } from "react-native-reanimated";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { OrderResponse } from "@repo/types";
import {
  AnimatePresence,
  ChevronRight,
  MotiView,
  X,
  Pressable,
  useOverlayClosing,
  useOverlayMoving,
  OverlayStill,
  useOverlayState,
} from "@repo/ui";
import { OrderDetailShimmer } from "@/components/shimmer";
import { PullToRefresh } from "@/components/ui/PullToRefresh";
import { useFade } from "@/components/ui/FocusRing";
import { AppModal } from "@/components/ui/AppModal";
import { useIdleReady } from "@/hooks/useIdleReady";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";
import { useReview } from "../hooks/useReview";
import {
  CancellationAlert,
  DriverCard,
  LogisticsInfo,
  MobileCarousel,
  OrderItemsList,
  OrderNotes,
  PaymentSummary,
  RestaurantCard,
  SafetyDisclaimer,
} from "./order-detail";

export interface OrderDetailHandle {
  open: (order: OrderResponse) => void;
}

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
    return (
      <AppModal visible={isOpen} name={name} keepMounted={isPrepared} onClose={close} height="93%">
        <StagedOrderDetail order={order} onClose={close} />
      </AppModal>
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
}

/** Follows the sheet, so that the order itself only renders when there is more of it to show. */
const StagedOrderDetail = memo(function StagedOrderDetail(props: OrderDetailProps) {
  return <OrderDetail {...props} {...useStages()} />;
});

const OrderDetail = memo(function OrderDetail({
  order,
  onClose,
  isLoading,
  hasRest,
  showReviewPrompt,
}: OrderDetailProps & ReturnType<typeof useStages>) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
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
          <MobileCarousel>
            <RestaurantCard restaurant={order.restaurant} onLeave={onClose} />
            <DriverCard driver={order.driver} />
          </MobileCarousel>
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

  const goReview = () => {
    onClose();
    if (order) router.push(`/orders/${order.id}/review`);
  };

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
                <Text className="text-[13px] font-bold text-lime-600 border-b-2 border-dotted border-lime-500/40">
                  Share your experience now
                </Text>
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
        refreshControl={
          <PullToRefresh
            onRefresh={onClose}
            pullText="Pull to close"
            releaseText="Release to close"
            refreshingText="Closing..."
            inSheet
          />
        }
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
