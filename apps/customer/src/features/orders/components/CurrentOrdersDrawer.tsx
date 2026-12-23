import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, Text, View, useWindowDimensions } from "react-native";
import Animated, { interpolate, useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { OrderResponse } from "@repo/types";
import { ArrowLeft, Compass, FileText, LoadingSpinner, X, Overlay, OverlayBackdrop, Pressable } from "@repo/ui";
import { useGoHome } from "@/hooks/useGoHome";
import {
  PullToRefresh,
  SheetPanel,
  ShimmerBox,
  StickyBar,
  TabPager,
  EmptyState,
  sileo,
  useIsTablet,
  useTabPager,
} from "@repo/app-ui";
import { CurrentOrderCardShimmer } from "@/components/shimmer";
import { DrawerHeader } from "@/components/ui/DrawerHeader";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";
import { ORDERS_OVERLAY, useUIStore } from "@/store/uiStore";
import { useCurrentOrders } from "../hooks/useCurrentOrders";
import { statusLabel } from "../constants";
import CancelOrderSheet, { type CancelOrderHandle } from "./CancelOrderSheet";
import CurrentOrderCard from "./CurrentOrderCard";
import OrderDetailsContent from "./OrderDetailsContent";
import OrderMapView from "./OrderMapView";
import { OrderPanel } from "./OrderPanel";
import OrderStatusSteps from "./OrderStatusSteps";
import OrderTab from "./OrderTab";

/** Web: the 92% high panel rests 540px down. */
const PANEL_REST_Y = 540;
/** List and detail push each other sideways. */
const VIEWS = ["LIST", "DETAIL"] as const;
/** By then they stand still. */
const SLIDE_MS = 340;
const TOP_SHADOW = "0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)";
const BUTTON_SHADOW = "0 1px 2px rgba(0,0,0,0.05)";
const PANEL_HEIGHT_RATIO = 0.92;
/** Smallest visible part of the panel on short screens: the driver, or the search for one. */
const MIN_PEEK = 280;
/** How long a new order may take to get into the list. */
const PLACED_FOR = 30_000;

function CurrentOrdersDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  // The list is in its header there and the map next to the order, so nothing pushes anything away
  const isTablet = useIsTablet();
  const goHome = useGoHome();
  const { width, height } = useWindowDimensions();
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
  const { place, slideTo, jumpTo } = useTabPager(VIEWS, view);
  // They are on their way at the tap already, whatever React still has to draw for it
  const show = useCallback(
    (next: "LIST" | "DETAIL") => {
      slideTo(next);
      requestAnimationFrame(() => setView(next));
    },
    [slideTo],
  );
  const [isMapVisible, setIsMapVisible] = useState(false);
  const [isPrepared, setIsPrepared] = useState(false);
  const cancelSheet = useRef<CancelOrderHandle>(null);

  const activeOrder = orders.find((o) => o.id === activeOrderId) ?? orders[0] ?? null;

  // What is on the page of another order is only drawn once that page stands still
  const [drawnId, setDrawnId] = useState<number | null>(null);
  const activeId = activeOrder?.id ?? null;
  useEffect(() => {
    const timer = setTimeout(() => setDrawnId(activeId), SLIDE_MS);
    return () => clearTimeout(timer);
  }, [activeId]);

  // Android back: DETAIL → LIST, otherwise close
  useMobileBackHandler(open, () => {
    if (view === "DETAIL" && !isTablet) show("LIST");
    else onClose();
  });

  // Drawing the cards takes over half a second on a slow phone, so do it once the page has settled
  useEffect(() => {
    const timer = setTimeout(() => setIsPrepared(true), 4000);
    return () => clearTimeout(timer);
  }, []);

  const openOrder = useCallback(
    (id: number) => {
      slideTo("DETAIL");
      requestAnimationFrame(() => {
        setActiveOrderId(id);
        setView("DETAIL");
      });
    },
    [slideTo],
  );

  // Keep the selection valid as orders come and go
  useEffect(() => {
    if (orders.length > 0 && (!activeOrderId || !orders.find((o) => o.id === activeOrderId))) {
      setActiveOrderId(orders[0].id);
    }
  }, [orders, activeOrderId]);

  // Opening: refresh, honour an order that was just placed or deep-linked, or jump straight to the only order
  const isAsked = useRef(false);
  useEffect(() => {
    if (open) {
      void refetch();
      const { id: pending, order } = pendingOpenOrder;
      if (pending) {
        isAsked.current = true;
        if (order) setPlaced(order);
        jumpTo("DETAIL");
        setActiveOrderId(pending);
        setView("DETAIL");
        pendingOpenOrder.id = null;
        pendingOpenOrder.order = null;
      } else if (isAsked.current && orders.length > 0) {
        // More orders came in: stay with the one that was asked for
      } else if (orders.length === 1) {
        jumpTo("DETAIL");
        setActiveOrderId(orders[0].id);
        setView("DETAIL");
      } else {
        setView("LIST");
      }
    } else {
      isAsked.current = false;
      const timer = setTimeout(() => {
        jumpTo("LIST");
        setView("LIST");
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [open, orders.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // The native map is only there once everything stands still, and stays for as long as the drawer is open: taking it
  // away at the tap on "back" held up the page that comes in
  const isOrderShown = open && (isTablet || view === "DETAIL");
  useEffect(() => {
    if (isOrderShown) {
      const timer = setTimeout(() => setIsMapVisible(true), 600);
      return () => clearTimeout(timer);
    }
    if (open) return;
    const timer = setTimeout(() => setIsMapVisible(false), 600);
    return () => clearTimeout(timer);
  }, [isOrderShown, open]);

  // ----- Bottom panel (drag between peek and fully open) -----
  const panelHeight = height * PANEL_HEIGHT_RATIO;
  const minY = Math.min(PANEL_REST_Y, panelHeight - MIN_PEEK);
  const ty = useSharedValue(panelHeight);
  const topHeight = useSharedValue(320);

  const orderTitle = (
    <>
      <View className="px-3 py-3 flex-row items-center justify-between">
        <View className="flex-row items-center gap-4">
          <Pressable
            onPress={() => show("LIST")}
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
  const topStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(Math.min(ty.value, minY), [0, minY / 2, minY], [-1.1, -0.5, 0]) * topHeight.value },
    ],
  }));

  const handleCancelled = (order: OrderResponse) => {
    sileo.success({
      title: `Đơn hàng tại ${order.restaurant?.name} đã được hủy`,
      description: `Hủy đơn hàng #${order.id}`,
      actionType: "order_cancel",
    });
    void refetch();
    if (orders.length <= 1) setTimeout(onClose, 500);
    else show("LIST");
  };

  const orderDetails = !activeOrder ? null : isTablet || drawnId === activeOrder.id ? (
    <OrderDetailsContent
      key={activeOrder.id}
      order={activeOrder}
      isActive={isOrderShown}
      onCancel={() => cancelSheet.current?.open(activeOrder)}
    />
  ) : (
    <View className="gap-3">
      <ShimmerBox className="h-28 rounded-[28px]" />
      <ShimmerBox className="h-40 rounded-[28px]" />
      <ShimmerBox className="h-52 rounded-[28px]" />
    </View>
  );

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

  const wideOrder = isLoading ? (
    <View className="flex-1 gap-4">
      <ShimmerBox className="h-28 rounded-[36px]" />
      <ShimmerBox className="flex-1 rounded-[36px]" />
    </View>
  ) : (
    <Animated.ScrollView
      key={activeOrder?.id}
      className="flex-1"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ gap: 12, paddingHorizontal: 4, paddingBottom: insets.bottom + 24 }}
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
    <>
      <DrawerHeader
        isPlain
        title="Current orders"
        subtitle={`${orders.length} active ${orders.length === 1 ? "order" : "orders"}`}
        onClose={onClose}
      >
        <ScrollView
          horizontal
          style={{ flexGrow: 0 }}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 10, paddingHorizontal: 4, alignItems: "center" }}
        >
          {isLoading
            ? [0, 1].map((i) => <ShimmerBox key={i} className="h-[64px] w-[220px] rounded-[24px]" />)
            : orders.map((o) => (
                <OrderTab key={o.id} order={o} isOn={o.id === activeOrder?.id} onPress={setActiveOrderId} />
              ))}
        </ScrollView>
      </DrawerHeader>
      {!isLoading && orders.length === 0 ? (
        <View className="flex-1 justify-center px-6 pb-20">{cards}</View>
      ) : (
        <View className="flex-1 flex-row gap-5 px-6 pt-1">
          <View style={{ flex: width >= 1000 ? 1.35 : 1, paddingBottom: insets.bottom + 24 }}>
            <View
              className="flex-1 overflow-hidden rounded-[40px] border border-gray-100 bg-white"
              style={{ boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)" }}
            >
              {isLoading ? <ShimmerBox className="flex-1" /> : map}
            </View>
          </View>
          <View className="flex-1">{wideOrder}</View>
        </View>
      )}
    </>
  );

  const phonePages = (
    <TabPager ids={VIEWS} value={view} place={place}>
      {(id) =>
        id === "LIST" ? (
          <View className="flex-1 bg-[#F7F7F7]">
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
          </View>
        ) : (
          <View className="flex-1 bg-black overflow-hidden">
            {/* Background map */}
            <View className="absolute inset-0 bg-gray-100">{map}</View>

            {/* Top card: title + stepper (slides away while the panel is dragged up) */}
            <Animated.View
              onLayout={(e) => {
                topHeight.value = e.nativeEvent.layout.height;
              }}
              style={[topStyle, { paddingTop: insets.top }]}
              className="absolute top-0 inset-x-0 z-20 pb-1.5"
            >
              {/* Drawn once, with room for the shadow below it */}
              <View renderToHardwareTextureAndroid pointerEvents="none" className="absolute inset-x-0 top-0 -bottom-14">
                <View
                  className="absolute inset-x-0 top-0 bottom-14 bg-[#F7F7F7] rounded-b-[40px]"
                  style={{ boxShadow: TOP_SHADOW }}
                />
              </View>
              {orderTitle}
            </Animated.View>

            <OrderPanel
              y={ty}
              height={panelHeight}
              restY={minY}
              bottom={insets.bottom + 40}
              isShown={isOrderShown}
              contentKey={activeOrder?.id}
            >
              {orderDetails}
            </OrderPanel>
          </View>
        )
      }
    </TabPager>
  );

  const cancel = (
    <CancelOrderSheet ref={cancelSheet} isPrepared={isPrepared && isOrderShown} onCancelled={handleCancelled} />
  );

  if (isTablet)
    return (
      <>
        <Overlay
          visible={open}
          name={ORDERS_OVERLAY}
          keepMounted={isPrepared}
          animationType="panel"
          onRequestClose={onClose}
        >
          <OverlayBackdrop className="bg-black/50" onPress={onClose} />
          <SheetPanel isDrawer isFlush radius={48} damping={18} className="bg-[#F8F9FA]">
            {widePage}
          </SheetPanel>
        </Overlay>
        {cancel}
      </>
    );
  return (
    <>
      <Overlay
        visible={open}
        name={ORDERS_OVERLAY}
        keepMounted={isPrepared}
        opaque
        animationType="slide"
        onRequestClose={() => (view === "DETAIL" ? show("LIST") : onClose())}
      >
        <View className="flex-1 bg-[#F8F9FA] overflow-hidden">{phonePages}</View>
      </Overlay>
      {cancel}
    </>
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
