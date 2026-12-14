import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, Text, View, useWindowDimensions } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  useAnimatedScrollHandler,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { orderApi } from "@repo/api";
import type { OrderResponse } from "@repo/types";
import {
  AnimatePresence,
  ArrowLeft,
  ClipboardList,
  Compass,
  FileText,
  LoadingSpinner,
  MotiView,
  X,
  useLoading,
  useSwipeConfirmation,
  Overlay,
  Pressable,
} from "@repo/ui";
import { useGoHome } from "@/hooks/useGoHome";
import { PullToRefresh, ShimmerBox, StickyBar, EmptyState, sileo, useIsTablet } from "@repo/app-ui";
import { CurrentOrderCardShimmer } from "@/components/shimmer";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";
import { ORDERS_OVERLAY, useUIStore } from "@/store/uiStore";
import { useCurrentOrders } from "../hooks/useCurrentOrders";
import { CANCELLATION_REASONS, statusLabel } from "../constants";
import CurrentOrderCard from "./CurrentOrderCard";
import OrderDetailsContent from "./OrderDetailsContent";
import OrderMapView from "./OrderMapView";
import OrderStatusSteps from "./OrderStatusSteps";
import OrderTab from "./OrderTab";

/** Web: the 92% high panel rests 540px down and springs with these values. */
const PANEL_REST_Y = 540;
const PANEL_SPRING = { stiffness: 300, damping: 30 };
/** List and detail push each other sideways. */
const VIEW_SPRING = { type: "spring", stiffness: 100, damping: 18 } as const;
/** Not when the drawer itself comes in with an order. */
const AT_ONCE = { type: "timing", duration: 0 } as const;
const TOP_SHADOW = "0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)";
const PANEL_SHADOW = "0 -20px 80px rgba(0,0,0,0.2)";
const BUTTON_SHADOW = "0 1px 2px rgba(0,0,0,0.05)";
const PANEL_HEIGHT_RATIO = 0.92;
/** Smallest visible part of the panel on short screens: the driver, or the search for one. */
const MIN_PEEK = 280;
/** How long a new order may take to get into the list. */
const PLACED_FOR = 30_000;

function CurrentOrdersDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  // The list, the map and the order are next to each other there, so nothing pushes anything away
  const isTablet = useIsTablet();
  const goHome = useGoHome();
  const { width, height } = useWindowDimensions();
  const { confirm } = useSwipeConfirmation();
  const { hide: hideLoading } = useLoading();
  const current = useCurrentOrders({ isDrawerOpen: open });
  const { refetch, refresh } = current;
  // Just placed, and maybe not in the list of the backend yet
  const [placed, setPlaced] = useState<OrderResponse | null>(null);
  const isListed = !!placed && current.orders.some((o) => o.id === placed.id);
  const orders = useMemo(
    () => (placed && !isListed ? [placed, ...current.orders] : current.orders),
    [placed, isListed, current.orders],
  );
  const isLoading = current.isLoading && !placed;
  useEffect(() => {
    if (!placed) return;
    // From here on, an order that is no longer listed is over
    if (isListed) return setPlaced(null);
    const timer = setTimeout(() => setPlaced(null), PLACED_FOR);
    return () => clearTimeout(timer);
  }, [placed, isListed]);

  const [activeOrderId, setActiveOrderId] = useState<number | null>(null);
  const [view, setView] = useState<"LIST" | "DETAIL">("LIST");
  const [showCancelReasons, setShowCancelReasons] = useState(false);
  const [isMapVisible, setIsMapVisible] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [isPrepared, setIsPrepared] = useState(false);
  const detailScroll = useRef<Animated.ScrollView>(null);

  const activeOrder = orders.find((o) => o.id === activeOrderId) ?? orders[0] ?? null;

  // Android back: DETAIL → LIST, otherwise close
  useMobileBackHandler(open, () => {
    if (view === "DETAIL" && !isTablet) setView("LIST");
    else onClose();
  });

  // Drawing the cards takes over half a second on a slow phone, so do it once the page has settled
  useEffect(() => {
    const timer = setTimeout(() => setIsPrepared(true), 4000);
    return () => clearTimeout(timer);
  }, []);

  const openOrder = useCallback((id: number) => {
    setActiveOrderId(id);
    setView("DETAIL");
  }, []);

  // Keep the selection valid as orders come and go
  useEffect(() => {
    if (orders.length > 0 && (!activeOrderId || !orders.find((o) => o.id === activeOrderId))) {
      setActiveOrderId(orders[0].id);
    }
  }, [orders, activeOrderId]);

  // Opening: refresh, honour an order that was just placed or deep-linked, or jump straight to the only order
  const isAsked = useRef(false);
  const [isDirect, setIsDirect] = useState(false);
  useEffect(() => {
    if (!isDirect) return;
    const timer = setTimeout(() => setIsDirect(false), 600);
    return () => clearTimeout(timer);
  }, [isDirect]);
  useEffect(() => {
    if (open) {
      void refetch();
      const { id: pending, order } = pendingOpenOrder;
      if (pending) {
        isAsked.current = true;
        if (order) setPlaced(order);
        setIsDirect(true);
        setActiveOrderId(pending);
        setView("DETAIL");
        pendingOpenOrder.id = null;
        pendingOpenOrder.order = null;
      } else if (isAsked.current && orders.length > 0) {
        // More orders came in: stay with the one that was asked for
      } else if (orders.length === 1) {
        setActiveOrderId(orders[0].id);
        setView("DETAIL");
      } else {
        setView("LIST");
      }
    } else {
      isAsked.current = false;
      const timer = setTimeout(() => setView("LIST"), 2000);
      return () => clearTimeout(timer);
    }
  }, [open, orders.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // Mount the native map only after the slide transition
  const isOrderShown = isTablet ? open : view === "DETAIL";
  useEffect(() => {
    if (isOrderShown) {
      const timer = setTimeout(() => setIsMapVisible(true), 600);
      return () => clearTimeout(timer);
    }
    setIsMapVisible(false);
  }, [isOrderShown]);

  // ----- Bottom panel (drag between peek and fully open) -----
  const panelHeight = height * PANEL_HEIGHT_RATIO;
  const minY = Math.min(PANEL_REST_Y, panelHeight - MIN_PEEK);
  const ty = useSharedValue(panelHeight);
  const startY = useSharedValue(0);
  const isExpanded = useSharedValue(false);
  const isDragging = useSharedValue(false);
  const dragOrigin = useSharedValue(0);
  const scrollY = useSharedValue(0);
  const topHeight = useSharedValue(320);

  useEffect(() => {
    isExpanded.value = false;
    setExpanded(false);
    if (view === "DETAIL") {
      scrollY.value = 0;
      ty.value = withSpring(minY, PANEL_SPRING);
    } else {
      ty.value = panelHeight;
    }
  }, [view, minY, panelHeight, ty, isExpanded, scrollY]);

  const onDetailScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });

  // The handle always moves the panel. The content does so while the panel is down, and once it is
  // open only when pulled down from the very top; any other movement scrolls.
  const makePan = (fromHandle: boolean) =>
    Gesture.Pan()
      .activeOffsetY([-6, 6])
      .onStart(() => {
        startY.value = ty.value;
        dragOrigin.value = 0;
        isDragging.value = fromHandle || !isExpanded.value;
      })
      .onUpdate((e) => {
        if (!isDragging.value) {
          if (scrollY.value > 0 || e.translationY <= 0) return;
          isDragging.value = true;
          dragOrigin.value = e.translationY;
        }
        const next = startY.value + e.translationY - dragOrigin.value;
        // Web `dragElastic={0.1}`
        ty.value = next < 0 ? next * 0.1 : next > minY ? minY + (next - minY) * 0.1 : next;
      })
      .onEnd((e) => {
        if (!isDragging.value) return;
        isDragging.value = false;
        const moved = e.translationY - dragOrigin.value;
        if (moved < -50 || e.velocityY < -300) isExpanded.value = true;
        else if (moved > 50 || e.velocityY > 300) isExpanded.value = false;
        ty.value = withSpring(isExpanded.value ? 0 : minY, PANEL_SPRING);
        runOnJS(setExpanded)(isExpanded.value);
      });

  const handlePan = makePan(true);
  const contentScroll = Gesture.Native();
  const contentPan = makePan(false).simultaneousWithExternalGesture(contentScroll);

  const orderTitle = (
    <>
      <View className="px-3 py-3 flex-row items-center justify-between">
        <View className="flex-row items-center gap-4">
          <Pressable
            onPress={() => setView("LIST")}
            className="w-10 h-10 rounded-full bg-white border border-gray-100 items-center justify-center active:scale-90"
          >
            <ArrowLeft size={20} color="#374151" />
          </Pressable>
          <View>
            <Text className="text-2xl leading-6 font-anton font-bold text-[#1A1A1A] uppercase tracking-tight">
              Order #{activeOrder?.id}
            </Text>
            <Text className="text-xs font-medium text-gray-500 mt-0.5">
              {statusLabel(activeOrder?.orderStatus || "")}
            </Text>
          </View>
        </View>
        <Pressable
          onPress={onClose}
          className="w-10 h-10 rounded-full bg-white items-center justify-center"
          style={{ boxShadow: BUTTON_SHADOW }}
        >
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
    </>
  );
  const panelStyle = useAnimatedStyle(() => ({ transform: [{ translateY: ty.value }] }));
  const topStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(Math.min(ty.value, minY), [0, minY / 2, minY], [-1.1, -0.5, 0]) * topHeight.value },
    ],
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

  const orderDetails = activeOrder ? (
    <OrderDetailsContent
      order={activeOrder}
      isActive={open}
      showCancelReasons={showCancelReasons}
      setShowCancelReasons={setShowCancelReasons}
      onCancel={handleCancelOrder}
      onConfirmCancel={handleConfirmCancel}
      cancellationReasons={CANCELLATION_REASONS}
    />
  ) : null;

  const handleExplore = () => {
    onClose();
    setTimeout(() => goHome({ recommend: "true" }), 300);
  };

  // Kept while the drawer opens and closes: drawing the cards again held up the answer to the tap
  const explore = useRef(handleExplore);
  explore.current = handleExplore;
  const cards = useMemo(
    () =>
      isLoading ? (
        <CurrentOrderCardShimmer />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No orders yet"
          description="Explore the restaurants around you!"
          buttonText="Order now"
          buttonIcon={Compass}
          onButtonPress={() => explore.current()}
          className="py-12"
        />
      ) : (
        orders.map((o) => <CurrentOrderCard key={o.id} order={o} onPress={openOrder} />)
      ),
    [isLoading, orders, openOrder],
  );

  const map =
    isMapVisible && activeOrder ? (
      <OrderMapView
        restaurantLocation={
          activeOrder.restaurant?.latitude && activeOrder.restaurant?.longitude
            ? {
                lat: Number(activeOrder.restaurant.latitude),
                lng: Number(activeOrder.restaurant.longitude),
              }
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
        orderStatus={activeOrder.orderStatus}
        isBare={isTablet}
      />
    ) : (
      <View className="flex-1 items-center justify-center gap-2 bg-gray-50/50">
        <LoadingSpinner size={32} color="#9CA3AF" />
        <Text className="text-sm font-medium text-gray-400">Loading map...</Text>
      </View>
    );

  const isBroad = width >= 1000;
  const wideMap = (
    <View
      className="overflow-hidden rounded-[40px] border-[6px] border-white bg-gray-100"
      style={[{ boxShadow: TOP_SHADOW }, isBroad ? { flex: 1.15 } : { height: Math.round(height * 0.32) }]}
    >
      {isLoading ? <ShimmerBox className="flex-1" /> : map}
    </View>
  );
  const wideOrder = isLoading ? (
    <View className="flex-1 gap-4">
      <ShimmerBox className="h-28 rounded-[36px]" />
      <ShimmerBox className="flex-1 rounded-[36px]" />
    </View>
  ) : (
    <Animated.ScrollView
      key={activeOrder?.id}
      ref={detailScroll}
      className="flex-1"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ gap: 12, paddingBottom: insets.bottom + 24 }}
    >
      {activeOrder ? (
        <View className="overflow-hidden rounded-[40px] border-4 border-white/50 bg-gray-300 p-3">
          <OrderStatusSteps status={activeOrder.orderStatus} createdAt={activeOrder.createdAt} />
        </View>
      ) : null}
      {orderDetails}
    </Animated.ScrollView>
  );
  const widePage = (
    <View className="flex-1 bg-[#F7F7F7]" style={{ paddingTop: insets.top }}>
      <View className="h-[88px] flex-row items-center gap-4 px-6">
        <View className="h-12 w-12 items-center justify-center rounded-2xl bg-lime-500">
          <ClipboardList size={24} color="#fff" strokeWidth={2.4} />
        </View>
        <View className="flex-1">
          <Text className="font-anton text-[30px] font-bold uppercase leading-[42px] text-[#1A1A1A]">
            Current Orders
          </Text>
          <Text className="-mt-1 text-sm font-medium text-gray-500">
            {orders.length} active {orders.length === 1 ? "order" : "orders"}
          </Text>
        </View>
        <Pressable
          onPress={onClose}
          accessibilityLabel="Close"
          className="h-12 w-12 items-center justify-center rounded-full border border-gray-100 bg-white active:scale-90"
          style={{ boxShadow: BUTTON_SHADOW }}
        >
          <X size={22} color="#4B5563" />
        </Pressable>
      </View>
      {!isLoading && orders.length === 0 ? (
        <View className="flex-1 justify-center px-6 pb-20">{cards}</View>
      ) : (
        <View className="flex-1 flex-row gap-5 px-6">
          <ScrollView
            style={{ width: isBroad ? "24%" : "30%", flexGrow: 0, marginHorizontal: -6 }}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ gap: 12, paddingHorizontal: 6, paddingTop: 4, paddingBottom: insets.bottom + 24 }}
            refreshControl={<PullToRefresh onRefresh={refresh} disabled={isLoading} />}
          >
            {isLoading
              ? [0, 1, 2].map((i) => <ShimmerBox key={i} className="h-36 rounded-[28px]" />)
              : orders.map((o) => (
                  <OrderTab key={o.id} order={o} isOn={o.id === activeOrder?.id} onPress={setActiveOrderId} />
                ))}
          </ScrollView>
          {isBroad ? (
            <>
              <View className="flex-row" style={{ flex: 1.15, paddingBottom: insets.bottom + 24 }}>
                {wideMap}
              </View>
              <View className="flex-1">{wideOrder}</View>
            </>
          ) : (
            <View className="flex-1 gap-4">
              {wideMap}
              {wideOrder}
            </View>
          )}
        </View>
      )}
    </View>
  );

  const phonePages = (
    <AnimatePresence initial={false}>
      {view === "LIST" ? (
        <MotiView
          key="list"
          from={{ translateX: -width }}
          animate={{ translateX: 0 }}
          exit={{ translateX: -width }}
          transition={isDirect ? AT_ONCE : VIEW_SPRING}
          className="absolute inset-0 bg-[#F7F7F7]"
        >
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
            stickyHeaderIndices={[0]}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <PullToRefresh
                onRefresh={refresh}
                disabled={isLoading}
                pullText="Pull to refresh"
                releaseText="Release to refresh"
                refreshingText="Updating..."
              />
            }
          >
            {/* Same place and size as the titles of History and Favorites */}
            <StickyBar
              className="flex-row items-center gap-4 mb-1 px-3"
              style={{ paddingTop: insets.top + 12, paddingBottom: 12 }}
            >
              <Pressable
                onPress={onClose}
                className="w-10 h-10 rounded-full bg-white border border-gray-100 items-center justify-center active:scale-90"
              >
                <ArrowLeft size={20} color="#374151" />
              </Pressable>
              <View>
                <Text
                  className="text-[32px] font-bold text-[#1A1A1A] uppercase font-anton"
                  style={{ lineHeight: 36, letterSpacing: -0.3 }}
                >
                  Current Orders
                </Text>
                <Text className="text-sm font-medium text-gray-500 mt-1">{orders.length} orders processing</Text>
              </View>
            </StickyBar>

            <View className="pt-2 px-3">{cards}</View>
          </ScrollView>
        </MotiView>
      ) : (
        <MotiView
          key="detail"
          from={{ translateX: width }}
          animate={{ translateX: 0 }}
          exit={{ translateX: width }}
          transition={isDirect ? AT_ONCE : VIEW_SPRING}
          className="absolute inset-0 bg-black overflow-hidden"
        >
          {/* Background map */}
          <View className="absolute inset-0 bg-gray-100">{map}</View>

          {/* Top card: title + stepper (slides away while the panel is dragged up) */}
          <Animated.View
            onLayout={(e) => {
              topHeight.value = e.nativeEvent.layout.height;
            }}
            style={[topStyle, { paddingTop: insets.top, boxShadow: TOP_SHADOW }]}
            className="absolute top-0 inset-x-0 z-20 bg-[#F7F7F7] rounded-b-[40px] pb-1.5"
          >
            {orderTitle}
          </Animated.View>

          {/* Draggable bottom panel */}
          <Animated.View
            style={[panelStyle, { height: panelHeight, boxShadow: PANEL_SHADOW }]}
            className="absolute bottom-0 inset-x-0 z-30 bg-[#F7F7F7] rounded-t-[46px]"
          >
            <GestureDetector gesture={handlePan}>
              <View className="w-full h-8 items-center justify-center pt-2">
                <View className="w-12 h-1.5 bg-gray-200 rounded-full" />
              </View>
            </GestureDetector>
            <GestureDetector gesture={Gesture.Simultaneous(contentPan, contentScroll)}>
              <Animated.ScrollView
                ref={detailScroll}
                onScroll={onDetailScroll}
                scrollEventThrottle={16}
                overScrollMode="never"
                bounces={false}
                scrollEnabled={expanded}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ padding: 12, paddingTop: 0, paddingBottom: insets.bottom + 40 }}
              >
                {orderDetails}
              </Animated.ScrollView>
            </GestureDetector>
          </Animated.View>
        </MotiView>
      )}
    </AnimatePresence>
  );

  return (
    <Overlay
      visible={open}
      name={ORDERS_OVERLAY}
      keepMounted={isPrepared}
      opaque
      animationType="slide"
      onRequestClose={() => (view === "DETAIL" && !isTablet ? setView("LIST") : onClose())}
    >
      <View className="flex-1 bg-[#F8F9FA] overflow-hidden">{isTablet ? widePage : phonePages}</View>
    </Overlay>
  );
}

/**
 * Deep-link hand-off (web: `sessionStorage.pending_open_order_id`): a notification tap can set
 * the order id before opening the drawer so it lands directly on that order's detail.
 */
export const pendingOpenOrder: { id: number | null; order?: OrderResponse | null } = { id: null };

const isWhole = (order: OrderResponse) => !!order.restaurant && !!order.orderItems?.every((item) => item.dish);

/** Shows an order that was just placed, on Home once the pages over it are gone. */
export function showPlacedOrder(order: OrderResponse, goHome: () => void) {
  const { setOrdersDrawerOpen, setReopenOrders } = useUIStore.getState();
  pendingOpenOrder.id = order.id;
  pendingOpenOrder.order = isWhole(order) ? order : null;
  setOrdersDrawerOpen(true);
  // Going to another page closes the drawers, but there is none to go to when Home was right below
  setReopenOrders(true);
  goHome();
  setTimeout(() => setReopenOrders(false), 1500);
}

/** The shell renders on every page change; without `memo` this would be built again each time. */
export default React.memo(CurrentOrdersDrawer);
