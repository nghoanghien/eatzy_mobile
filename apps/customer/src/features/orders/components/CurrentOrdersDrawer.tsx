import React, { useEffect, useRef, useState } from "react";
import { Modal, Pressable, RefreshControl, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { orderApi } from "@repo/api";
import {
  AnimatePresence,
  ArrowLeft,
  OrderCardShimmer,
  Compass,
  FileText,
  Loader2,
  MotiView,
  X,
  useLoading,
  useSwipeConfirmation,
} from "@repo/ui";
import { EmptyState } from "@/components/ui/EmptyState";
import { sileo } from "@/components/DynamicIslandToast";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";
import { useCurrentOrders } from "../hooks/useCurrentOrders";
import { CANCELLATION_REASONS, statusLabel } from "../constants";
import CurrentOrderCard from "./CurrentOrderCard";
import OrderDetailsContent from "./OrderDetailsContent";
import OrderMapView from "./OrderMapView";
import OrderStatusSteps from "./OrderStatusSteps";

const COLLAPSED_PEEK = 240;

export default function CurrentOrdersDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { height } = useWindowDimensions();
  const { confirm } = useSwipeConfirmation();
  const { hide: hideLoading } = useLoading();
  const { orders, isLoading, refetch, refresh } = useCurrentOrders({ isDrawerOpen: open });

  const [activeOrderId, setActiveOrderId] = useState<number | null>(null);
  const [view, setView] = useState<"LIST" | "DETAIL">("LIST");
  const [refreshing, setRefreshing] = useState(false);
  const [showCancelReasons, setShowCancelReasons] = useState(false);
  const [isMapVisible, setIsMapVisible] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const detailScroll = useRef<ScrollView>(null);

  const activeOrder = orders.find((o) => o.id === activeOrderId) ?? orders[0] ?? null;

  // Android back: DETAIL → LIST, otherwise close
  useMobileBackHandler(open, () => {
    if (view === "DETAIL") setView("LIST");
    else onClose();
  });

  // Keep the selection valid as orders come and go
  useEffect(() => {
    if (orders.length > 0 && (!activeOrderId || !orders.find((o) => o.id === activeOrderId))) {
      setActiveOrderId(orders[0].id);
    }
  }, [orders, activeOrderId]);

  // Opening: refresh, honour a pending deep-linked order, or jump straight to the only order
  useEffect(() => {
    if (open) {
      void refetch();
      const pending = pendingOpenOrder.id;
      if (pending) {
        setActiveOrderId(pending);
        setView("DETAIL");
        pendingOpenOrder.id = null;
      } else if (orders.length === 1) {
        setActiveOrderId(orders[0].id);
        setView("DETAIL");
      } else {
        setView("LIST");
      }
    } else {
      const timer = setTimeout(() => setView("LIST"), 2000);
      return () => clearTimeout(timer);
    }
  }, [open, orders.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // Mount the native map only after the slide transition
  useEffect(() => {
    if (view === "DETAIL") {
      const timer = setTimeout(() => setIsMapVisible(true), 600);
      return () => clearTimeout(timer);
    }
    setIsMapVisible(false);
  }, [view]);

  // ----- Bottom panel (drag between peek and fully open) -----
  const panelHeight = height * 0.92;
  const minY = panelHeight - COLLAPSED_PEEK;
  const ty = useSharedValue(minY);
  const startY = useSharedValue(0);

  useEffect(() => {
    if (view === "DETAIL") {
      ty.value = minY;
      setExpanded(false);
    }
  }, [view, minY, ty]);

  const pan = Gesture.Pan()
    .onStart(() => {
      startY.value = ty.value;
    })
    .onUpdate((e) => {
      ty.value = Math.min(Math.max(startY.value + e.translationY, 0), minY);
    })
    .onEnd((e) => {
      const goUp = e.velocityY < -300 || (ty.value < minY / 2 && e.velocityY < 300);
      const target = goUp ? 0 : minY;
      ty.value = withSpring(target, { damping: 30, stiffness: 300 });
      runOnJS(setExpanded)(target === 0);
    });

  const panelStyle = useAnimatedStyle(() => ({ transform: [{ translateY: ty.value }] }));
  const topStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(ty.value, [0, minY / 2, minY], [-320, -160, 0]) }],
  }));

  const handleCancelOrder = () => {
    setShowCancelReasons(true);
    setTimeout(() => detailScroll.current?.scrollToEnd({ animated: true }), 100);
  };

  const handleConfirmCancel = (reason: string) => {
    confirm({
      title: "Xác nhận hủy đơn",
      description: `Lý do: ${reason}. Vuốt để xác nhận hủy đơn hàng #${activeOrder?.id}`,
      confirmText: "Xác nhận hủy",
      type: "danger",
      onConfirm: async () => {
        if (!activeOrder) return;
        try {
          await orderApi.cancelOrder(activeOrder.id, reason);
          hideLoading();
          sileo.success({
            title: `Đơn hàng tại ${activeOrder.restaurant?.name} đã được hủy`,
            description: `Hủy đơn hàng #${activeOrder.id}`,
            actionType: "order_cancel",
          });
          setShowCancelReasons(false);
          void refetch();
          if (orders.length <= 1) setTimeout(onClose, 500);
          else setView("LIST");
        } catch {
          sileo.error({ title: "Lỗi", description: "Không thể hủy đơn hàng" });
        }
      },
    });
  };

  const handleExplore = () => {
    onClose();
    setTimeout(() => router.push({ pathname: "/home", params: { recommend: "true" } }), 300);
  };

  return (
    <Modal visible={open} animationType="slide" onRequestClose={() => (view === "DETAIL" ? setView("LIST") : onClose())} statusBarTranslucent>
      <View className="flex-1 bg-[#F8F9FA] overflow-hidden">
        <AnimatePresence exitBeforeEnter>
          {view === "LIST" ? (
            <MotiView
              key="list"
              from={{ translateX: -400, opacity: 0 }}
              animate={{ translateX: 0, opacity: 1 }}
              exit={{ translateX: -400, opacity: 0 }}
              transition={{ type: "timing", duration: 250 }}
              className="flex-1 bg-[#F7F7F7]"
            >
              <ScrollView
                className="flex-1"
                contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: insets.bottom + 24 }}
                showsVerticalScrollIndicator={false}
                refreshControl={
                  <RefreshControl
                    refreshing={refreshing}
                    onRefresh={async () => {
                      setRefreshing(true);
                      await refresh();
                      setRefreshing(false);
                    }}
                    tintColor="#78C841"
                  />
                }
              >
                <View className="flex-row items-center gap-4 py-3 mb-1 px-1" style={{ paddingTop: insets.top + 12 }}>
                  <Pressable onPress={onClose} className="w-10 h-10 rounded-full bg-white border border-gray-100 items-center justify-center active:scale-90">
                    <ArrowLeft size={20} color="#374151" />
                  </Pressable>
                  <View>
                    <Text className="text-[32px] font-bold text-[#1A1A1A] uppercase font-anton" style={{ lineHeight: 36 }}>
                      Current Orders
                    </Text>
                    <Text className="text-sm font-medium text-gray-500 mt-1">{orders.length} orders processing</Text>
                  </View>
                </View>

                <View className="pt-2">
                  {isLoading ? (
                    <OrderCardShimmer />
                  ) : orders.length === 0 ? (
                    <EmptyState
                      icon={FileText}
                      title="No orders yet"
                      description="Explore the restaurants around you!"
                      buttonText="Order now"
                      buttonIcon={Compass}
                      onButtonPress={handleExplore}
                      className="py-12"
                    />
                  ) : (
                    orders.map((o) => (
                      <CurrentOrderCard
                        key={o.id}
                        order={o}
                        onPress={() => {
                          setActiveOrderId(o.id);
                          setView("DETAIL");
                        }}
                      />
                    ))
                  )}
                </View>
              </ScrollView>
            </MotiView>
          ) : (
            <MotiView
              key="detail"
              from={{ translateX: 400, opacity: 0 }}
              animate={{ translateX: 0, opacity: 1 }}
              exit={{ translateX: 400, opacity: 0 }}
              transition={{ type: "timing", duration: 250 }}
              className="flex-1 bg-black"
            >
              {/* Background map */}
              <View className="absolute inset-0 bg-gray-100">
                {isMapVisible && activeOrder ? (
                  <OrderMapView
                    restaurantLocation={
                      activeOrder.restaurant?.latitude && activeOrder.restaurant?.longitude
                        ? { lat: Number(activeOrder.restaurant.latitude), lng: Number(activeOrder.restaurant.longitude) }
                        : undefined
                    }
                    deliveryLocation={
                      activeOrder.deliveryLatitude && activeOrder.deliveryLongitude
                        ? { lat: Number(activeOrder.deliveryLatitude), lng: Number(activeOrder.deliveryLongitude) }
                        : undefined
                    }
                    driverLocation={
                      activeOrder.driver?.latitude && activeOrder.driver?.longitude
                        ? { lat: Number(activeOrder.driver.latitude), lng: Number(activeOrder.driver.longitude) }
                        : undefined
                    }
                    restaurantName={activeOrder.restaurant?.name}
                    deliveryAddress={activeOrder.deliveryAddress}
                    orderStatus={activeOrder.orderStatus}
                  />
                ) : (
                  <View className="flex-1 items-center justify-center gap-2 bg-gray-50/50">
                    <Loader2 size={32} color="#9CA3AF" />
                    <Text className="text-sm font-medium text-gray-400">Loading map...</Text>
                  </View>
                )}
              </View>

              {/* Top card: title + stepper (slides away while the panel is dragged up) */}
              <Animated.View
                style={[topStyle, { paddingTop: insets.top }]}
                className="absolute top-0 inset-x-0 z-20 bg-[#F7F7F7] rounded-b-[40px] pb-1.5"
              >
                <View className="px-3 py-3 flex-row items-center justify-between">
                  <View className="flex-row items-center gap-4">
                    <Pressable onPress={() => setView("LIST")} className="w-10 h-10 rounded-full bg-white border border-gray-100 items-center justify-center active:scale-90">
                      <ArrowLeft size={20} color="#374151" />
                    </Pressable>
                    <View>
                      <Text className="text-2xl font-anton font-bold text-[#1A1A1A] uppercase">Order #{activeOrder?.id}</Text>
                      <Text className="text-xs font-medium text-gray-500 mt-0.5">{statusLabel(activeOrder?.orderStatus || "")}</Text>
                    </View>
                  </View>
                  <Pressable onPress={onClose} className="w-10 h-10 rounded-full bg-white items-center justify-center">
                    <X size={20} color="#4B5563" />
                  </Pressable>
                </View>
                {activeOrder && (
                  <View className="px-1">
                    <View className="bg-gray-300 rounded-[40px] p-3 border-4 border-white/50 overflow-hidden">
                      <OrderStatusSteps status={activeOrder.orderStatus} createdAt={activeOrder.createdAt} />
                    </View>
                  </View>
                )}
              </Animated.View>

              {/* Draggable bottom panel */}
              <Animated.View
                style={[panelStyle, { height: panelHeight }]}
                className="absolute bottom-0 inset-x-0 z-30 bg-[#F7F7F7] rounded-t-[46px] overflow-hidden"
              >
                <GestureDetector gesture={pan}>
                  <View className="w-full h-8 items-center justify-center pt-2">
                    <View className="w-12 h-1.5 bg-gray-200 rounded-full" />
                  </View>
                </GestureDetector>
                <ScrollView
                  ref={detailScroll}
                  scrollEnabled={expanded}
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{ padding: 12, paddingTop: 0, paddingBottom: insets.bottom + 40 }}
                >
                  {activeOrder && (
                    <OrderDetailsContent
                      order={activeOrder}
                      showCancelReasons={showCancelReasons}
                      setShowCancelReasons={setShowCancelReasons}
                      onCancel={handleCancelOrder}
                      onConfirmCancel={handleConfirmCancel}
                      cancellationReasons={CANCELLATION_REASONS}
                    />
                  )}
                </ScrollView>
              </Animated.View>
            </MotiView>
          )}
        </AnimatePresence>
      </View>
    </Modal>
  );
}

/**
 * Deep-link hand-off (web: `sessionStorage.pending_open_order_id`): a notification tap can set
 * the order id before opening the drawer so it lands directly on that order's detail.
 */
export const pendingOpenOrder: { id: number | null } = { id: null };
