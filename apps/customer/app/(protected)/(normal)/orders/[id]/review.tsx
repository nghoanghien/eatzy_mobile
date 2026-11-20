import React, { useEffect, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, CheckCircle2, Glass, MotiView, Store, Truck, useLoading } from "@repo/ui";
import { ReviewCard } from "@/features/orders/components/order-review/ReviewCard";
import { useOrderDetail } from "@/features/orders/hooks/useOrderDetail";
import { useReview } from "@/features/orders/hooks/useReview";

type Tab = "restaurant" | "driver";

export default function OrderReviewPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { hide } = useLoading();
  const orderId = Number(id);

  const [activeTab, setActiveTab] = useState<Tab>("restaurant");
  const [refreshing, setRefreshing] = useState(false);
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

  const tabs: { id: Tab; label: string; icon: typeof Store }[] = [
    { id: "restaurant", label: "Cửa hàng", icon: Store },
    { id: "driver", label: "Tài xế", icon: Truck },
  ];

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 12, paddingTop: insets.top + 8, paddingBottom: 160 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              if (orderId) await fetchOrder(orderId);
              setRefreshing(false);
            }}
            tintColor="#78C841"
            progressViewOffset={insets.top}
          />
        }
      >
        <View className="flex-row items-center gap-4 py-3 pb-2">
          <Pressable
            onPress={() => router.back()}
            className="w-10 h-10 rounded-full bg-white border border-gray-100 items-center justify-center active:scale-90"
          >
            <ArrowLeft size={20} color="#374151" />
          </Pressable>
          <View className="flex-1">
            <Text className="text-[32px] font-bold text-[#1A1A1A] uppercase font-anton" style={{ lineHeight: 36, letterSpacing: -0.3 }}>
              Rate Your Experience
            </Text>
            <Text className="text-sm font-medium text-gray-500 mt-1">
              {order ? `Share your feedback about #${order.id}` : "Loading order details..."}
            </Text>
          </View>
        </View>

        <View className="mt-6">
          {isLoading ? (
            <View className="rounded-[40px] bg-gray-200/60" style={{ height: 520 }} />
          ) : activeTab === "restaurant" ? (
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
          ) : (
            <ReviewCard
              variant="driver"
              name={driver?.name ?? "Driver"}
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
          )}
        </View>

        {!isLoading && (
          <View className="my-10 items-center opacity-30">
            <CheckCircle2 size={32} color="#6B7280" />
            <Text className="text-sm font-bold max-w-[260px] text-center leading-5 mt-4">
              Your feedback helps us maintain high quality standards for the Eatzy community
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Bottom switcher (BottomNav style) */}
      <View className="absolute left-0 right-0 items-center px-4" style={{ bottom: Math.max(insets.bottom, 8) }} pointerEvents="box-none">
        <MotiView from={{ translateY: 50, opacity: 0 }} animate={{ translateY: 0, opacity: 1 }}>
          <Glass className="flex-row items-center justify-center gap-1.5 rounded-[32px] border border-white/40 bg-white/60 backdrop-blur-xl px-3 py-3 overflow-hidden">
            {tabs.map((t) => {
              const active = activeTab === t.id;
              const Icon = t.icon;
              return (
                <Pressable key={t.id} onPress={() => setActiveTab(t.id)} className="items-center justify-center h-[60px] min-w-[64px] active:scale-95">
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
          </Glass>
        </MotiView>
      </View>
    </View>
  );
}
