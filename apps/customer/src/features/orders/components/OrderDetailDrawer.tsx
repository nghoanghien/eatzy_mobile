import React, { useEffect, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { OrderResponse } from "@repo/types";
import { AnimatePresence, ChevronRight, MotiView, OrderDetailDrawerShimmer, X } from "@repo/ui";
import { AppModal } from "@/components/ui/AppModal";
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

/** History order detail: restaurant/driver carousel, items, route, payment and a review prompt. */
export default function OrderDetailDrawer({
  open,
  onClose,
  order,
}: {
  open: boolean;
  onClose: () => void;
  order: OrderResponse | null;
}) {
  useMobileBackHandler(open, onClose);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [isLoading, setIsLoading] = useState(false);
  const [showReviewPrompt, setShowReviewPrompt] = useState(false);

  // Short skeleton, then reveal the review prompt half a second later
  useEffect(() => {
    if (!open) return;
    setIsLoading(true);
    setShowReviewPrompt(false);
    let promptTimer: ReturnType<typeof setTimeout>;
    const timer = setTimeout(() => {
      setIsLoading(false);
      promptTimer = setTimeout(() => setShowReviewPrompt(true), 500);
    }, 600);
    return () => {
      clearTimeout(timer);
      clearTimeout(promptTimer);
    };
  }, [open]);

  const restaurant = order?.restaurant;
  const driver = order?.driver;
  const isCancelled = order?.orderStatus === "CANCELLED";

  const { isRestaurantReviewed, isDriverReviewed, isLoading: isReviewLoading } = useReview(
    order?.id ?? 0,
    restaurant?.imageUrl,
    driver?.avatarUrl
  );
  const reviewedBoth = isRestaurantReviewed && isDriverReviewed;

  if (!order) return null;

  const reviewText = !isRestaurantReviewed && !isDriverReviewed
    ? "How was your experience?"
    : !isRestaurantReviewed
      ? "How was the store?"
      : !isDriverReviewed
        ? "How was the driver?"
        : "";

  const goReview = () => {
    onClose();
    router.push(`/orders/${order.id}/review`);
  };

  return (
    <AppModal visible={open} onClose={onClose} height="96%">
      <View className="bg-[#F8F9FA] px-6 py-5 border-b border-gray-100 flex-row items-center justify-between">
        <View>
          <Text className="text-2xl font-anton font-bold text-[#1A1A1A] uppercase">ORDER DETAILS</Text>
          <Text className="text-gray-500 text-xs font-semibold mt-0.5">Order ID: #{order.id}</Text>
        </View>
        <Pressable onPress={onClose} className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center active:scale-95">
          <X size={20} color="#4B5563" />
        </Pressable>
      </View>

      <AnimatePresence>
        {!isLoading && order.orderStatus === "DELIVERED" && showReviewPrompt && !isReviewLoading && !reviewedBoth && (
          <MotiView
            key="review-prompt"
            from={{ opacity: 0, translateY: -10 }}
            animate={{ opacity: 1, translateY: 0 }}
            exit={{ opacity: 0 }}
            className="border-b border-gray-100/50 bg-[#F8F9FA] px-4 py-4"
          >
            <Pressable onPress={goReview} className="items-center gap-0.5 active:scale-95">
              <Text className="text-[17px] font-bold text-[#1A1A1A]">{reviewText}</Text>
              <View className="flex-row items-center gap-1">
                <Text className="text-[13px] font-bold text-lime-600 border-b-2 border-dotted border-lime-500/40">Share your experience now</Text>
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
        refreshControl={<RefreshControl refreshing={false} onRefresh={onClose} tintColor="#78C841" title="Pull to close" />}
      >
        {isLoading ? (
          <OrderDetailDrawerShimmer />
        ) : (
          <MotiView from={{ opacity: 0 }} animate={{ opacity: 1 }} className="gap-3">
            {isCancelled && <CancellationAlert reason={order.cancellationReason} />}
            <MobileCarousel>
              <RestaurantCard restaurant={restaurant} />
              <DriverCard driver={driver} />
            </MobileCarousel>
            <OrderItemsList order={order} />
            <LogisticsInfo order={order} />
            <PaymentSummary order={order} />
            <View className="gap-6 mt-4">
              {order.specialInstructions ? <OrderNotes notes={order.specialInstructions} /> : null}
              {reviewedBoth && showReviewPrompt && !isReviewLoading && (
                <Pressable onPress={goReview} className="items-center gap-0.5 active:scale-95">
                  <Text className="text-[17px] font-bold text-[#1A1A1A]">Thank you for your review!</Text>
                  <View className="flex-row items-center gap-1">
                    <Text className="text-[13px] font-bold text-lime-600 border-b-2 border-dashed border-lime-500/40">View your review</Text>
                    <ChevronRight size={16} color="#65A30D" strokeWidth={3} />
                  </View>
                </Pressable>
              )}
              <SafetyDisclaimer />
            </View>
          </MotiView>
        )}
      </ScrollView>
    </AppModal>
  );
}
