import React, { useEffect, useState, type ReactNode } from "react";
import { BackHandler, Linking, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  runOnUI,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaFrame, useSafeAreaInsets } from "react-native-safe-area-context";
import { orderApi } from "@repo/api";
import { BackdropBlur, SwipeSlider, sileo, useIsTablet, webTiming } from "@repo/app-ui";
import { count } from "@repo/app-ui/kit";
import { getErrorMessage } from "@repo/lib";
import type { OrderResponse } from "@repo/types";
import { Check, ChevronLeft, Compass, MotiView, Package, Phone, Pressable, type LucideIcon } from "@repo/ui";
import { home } from "@/features/home/homeStore";
import { CustomerCard } from "./CustomerCard";
import { EarningLine } from "./EarningCard";
import { OrderContent } from "./OrderContent";
import { RouteLines } from "./RouteLines";
import { StageCard, StageHint } from "./StageCard";
import { STAGES, STEP_NAMES, isWorking, paymentOf, stageOf, type Stage } from "./driverOrder";
import { useLiveOrders } from "./useLiveOrders";

type View_ = "brief" | "main" | "detail";

/** On a tablet, where it stands at the left and leaves the rest to the map. */
export const PANEL_WIDTH = 460;
/** The handle, over all of the views. */
const HANDLE = 26;
const SPRING = { damping: 18, stiffness: 100 };
/** The spring goes past its end: there is still panel below the edge of the screen. */
const SPARE = 60;
/** Dragged so far, or thrown so fast that it would get there, the panel opens or closes. */
const DRAG_TO_TURN = 70;
const THROW_SECONDS = 0.15;
/** Thrown faster, it would swing too far past its place. */
const MOST_SPEED = 1200;
/** The part of the way up in which what floats above the panel fades out. */
const GONE_FROM = 0.05;
const GONE_AT = 0.6;

const NEXT_STEP: Partial<Record<Stage, (id: number) => Promise<unknown>>> = {
  READY: orderApi.markOrderAsPickedUp,
  PICKED_UP: orderApi.markOrderAsArrived,
  ARRIVED: orderApi.markOrderAsDelivered,
};

const call = (phone?: string) => {
  if (phone) Linking.openURL(`tel:${phone}`).catch(() => {});
  else sileo.info({ title: "No phone number", description: "Send the customer a message instead." });
};

function showTheWay(order: OrderResponse) {
  const toStore = STAGES[stageOf(order)].goesTo === "store";
  const lat = toStore ? order.restaurant?.latitude : order.deliveryLatitude;
  const lng = toStore ? order.restaurant?.longitude : order.deliveryLongitude;
  if (!lat || !lng) return void sileo.info({ title: "The address has no place on the map" });
  Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`).catch(
    () => {},
  );
}

interface OrderPanelProps {
  order: OrderResponse;
  /** They float above it while it is small. */
  buttons: ReactNode;
}

/** The order being delivered: small over the map, or open with everything about it and the slider for the next step. */
export function OrderPanel({ order, buttons }: OrderPanelProps) {
  const insets = useSafeAreaInsets();
  const isTablet = useIsTablet();
  // The window of React Native ends above the status bar
  const { height: screen } = useSafeAreaFrame();
  const [view, setView] = useState<View_>("brief");
  const isOpen = view !== "brief";
  const [heights, setHeights] = useState<Partial<Record<View_, number>>>({});
  const measure = (id: View_) => (event: LayoutChangeEvent) => {
    const height = Math.round(event.nativeEvent.layout.height);
    setHeights((old) => (old[id] === height ? old : { ...old, [id]: height }));
  };

  useEffect(() => home.setPanelOpen(isOpen), [isOpen]);
  useEffect(() => {
    if (!isOpen) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      setView(view === "detail" ? "main" : "brief");
      return true;
    });
    return () => sub.remove();
  }, [isOpen, view]);

  // It moves as a whole, at its full height: only the part above the edge of the screen is seen
  const detailHeight = Math.round(screen * 0.78);
  const height = HANDLE + (view === "detail" ? detailHeight : (heights[view] ?? 0));
  const isMeasured = view === "detail" || heights[view] !== undefined;
  const top = useSharedValue(screen);
  const rest = useSharedValue(screen);
  const from = useSharedValue(screen);
  const briefTop = screen - HANDLE - (heights.brief ?? 0);
  const mainTop = screen - HANDLE - (heights.main ?? 0);
  useEffect(() => {
    if (!isMeasured) return;
    const place = screen - height;
    runOnUI(() => {
      // Most of the time it is on its way there already
      if (rest.value === place) return;
      rest.value = place;
      top.value = withSpring(place, SPRING);
    })();
  }, [height, isMeasured, rest, screen, top]);

  /** It moves at once, and does not wait until the other view is drawn. */
  const turn = (next: "brief" | "main") => {
    const place = next === "brief" ? briefTop : mainTop;
    rest.value = place;
    top.value = withSpring(place, SPRING);
    setView(next);
  };

  // The list in the details scrolls by itself, and the slider moves sideways
  const drag = Gesture.Pan()
    .enabled(view !== "detail")
    .activeOffsetY([-10, 10])
    .failOffsetX([-16, 16])
    .onStart(() => {
      from.value = top.value;
    })
    .onUpdate(({ translationY }) => {
      const isTurning = isOpen ? translationY > 0 : translationY < 0;
      top.value = from.value + (isTurning ? translationY : translationY / 6);
    })
    .onEnd(({ translationY, velocityY }) => {
      const reach = translationY + velocityY * THROW_SECONDS;
      const isTurned = isOpen ? reach > DRAG_TO_TURN : reach < -DRAG_TO_TURN;
      if (isTurned) rest.value = isOpen ? briefTop : mainTop;
      // On from the speed of the finger
      const velocity = Math.min(MOST_SPEED, Math.max(-MOST_SPEED, velocityY));
      top.value = withSpring(rest.value, { ...SPRING, velocity });
      if (isTurned) runOnJS(setView)(isOpen ? "brief" : "main");
    });
  const place = useAnimatedStyle(() => ({ transform: [{ translateY: top.value }] }));

  // What floats above it goes with the finger, not only once that has let go
  const way = (heights.main ?? 0) - (heights.brief ?? 0);
  const start = briefTop;
  const openness = useDerivedValue(() => {
    if (way <= 0) return isOpen ? 1 : 0;
    const part = (start - top.value) / way;
    return Math.min(1, Math.max(0, (part - GONE_FROM) / (GONE_AT - GONE_FROM)));
  }, [isOpen, start, way]);

  const bottom = insets.bottom + 20;
  return (
    <Animated.View
      pointerEvents="box-none"
      style={[styles.place, isTablet && styles.aside, { height: screen + SPARE }, place]}
    >
      <Shown isOn={!isOpen} openness={openness} y={10} scale={0.95} style={styles.buttons}>
        {buttons}
      </Shown>
      <Shown isOn={!isOpen} openness={openness} y={90} style={styles.customer}>
        <CustomerCard order={order} onCall={() => call(order.customer?.phoneNumber)} />
      </Shown>

      <GestureDetector gesture={drag}>
        <View className="flex-1 rounded-t-[44px]" style={styles.panel}>
          <View pointerEvents="none" className="absolute inset-0 overflow-hidden rounded-t-[44px]">
            <BackdropBlur radius={12} fallbackColor="rgba(250,250,250,0.98)" />
            <View className="absolute inset-0 bg-white/60" />
          </View>
          <Pressable
            onPress={() => turn(isOpen ? "brief" : "main")}
            accessibilityRole="button"
            accessibilityLabel={isOpen ? "Make the order smaller" : "Show all of the order"}
            className="items-center justify-center"
            style={{ height: HANDLE }}
          >
            <View className="h-1.5 w-12 rounded-full bg-gray-300" />
          </Pressable>

          <View className="flex-1">
            <Layer isOn={view === "brief"} y={10} onLayout={measure("brief")}>
              <Brief order={order} bottom={bottom} onPress={() => turn("main")} />
            </Layer>
            <Layer isOn={view === "main"} x={view === "detail" ? -20 : 0} onLayout={measure("main")}>
              <Main order={order} bottom={bottom} onDetails={() => setView("detail")} onStep={() => turn("brief")} />
            </Layer>
            <Layer isOn={view === "detail"} x={20}>
              {view === "detail" ? (
                <View style={{ height: detailHeight }}>
                  <View className="flex-row items-center gap-3 border-b border-gray-200 px-6 pb-4 pt-1">
                    <Pressable
                      onPress={() => setView("main")}
                      accessibilityRole="button"
                      accessibilityLabel="Back"
                      className="h-9 w-9 items-center justify-center rounded-full bg-gray-200/80 active:scale-95"
                    >
                      <ChevronLeft size={20} color="#374151" />
                    </Pressable>
                    <View>
                      <Text className="font-anton text-2xl font-bold uppercase leading-[30px] text-[#1A1A1A]">
                        Order content
                      </Text>
                      <Text className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                        Order ID: #{order.id}
                      </Text>
                    </View>
                  </View>
                  <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ padding: 16, paddingBottom: bottom }}
                  >
                    <OrderContent order={order} />
                  </ScrollView>
                </View>
              ) : null}
            </Layer>
          </View>
        </View>
      </GestureDetector>
    </Animated.View>
  );
}

interface ShownProps {
  isOn: boolean;
  /** Where it comes from and goes to. */
  x?: number;
  y?: number;
}

function Shown({
  isOn,
  openness,
  y = 0,
  scale = 1,
  style,
  children,
}: ShownProps & { openness: SharedValue<number>; scale?: number; style: object; children: ReactNode }) {
  const look = useAnimatedStyle(() => ({
    opacity: 1 - openness.value,
    transform: [{ translateY: y * openness.value }, { scale: 1 - (1 - scale) * openness.value }],
  }));
  return (
    <Animated.View
      pointerEvents={isOn ? "box-none" : "none"}
      importantForAccessibility={isOn ? "auto" : "no-hide-descendants"}
      style={[style, look]}
    >
      {children}
    </Animated.View>
  );
}

/** One of the views in the panel. They lie on each other, and each keeps its own height. */
function Layer({
  isOn,
  x = 0,
  y = 0,
  onLayout,
  children,
}: ShownProps & { onLayout?: (event: LayoutChangeEvent) => void; children: ReactNode }) {
  return (
    <MotiView
      animate={{ opacity: isOn ? 1 : 0, translateX: isOn ? 0 : x, translateY: isOn ? 0 : y }}
      transition={webTiming(150)}
      pointerEvents={isOn ? "auto" : "none"}
      importantForAccessibility={isOn ? "auto" : "no-hide-descendants"}
      onLayout={onLayout}
      style={styles.layer}
    >
      {children}
    </MotiView>
  );
}

const Title = ({ order, aside }: { order: OrderResponse; aside?: ReactNode }) => (
  <View className="flex-row items-center justify-between border-b border-gray-200/70 px-6 pb-4 pt-1">
    <Text numberOfLines={1} className="h-8 flex-1 text-xl font-bold leading-8 tracking-tight text-[#1A1A1A]">
      {STAGES[stageOf(order)].title}
    </Text>
    {aside}
  </View>
);

function Steps({ done }: { done: number }) {
  return (
    <View className="w-full max-w-[340px] flex-row self-center">
      <View className="absolute left-[16.6%] right-[16.6%] top-[11px] border-t-2 border-dotted border-gray-300" />
      {STEP_NAMES.map((name, i) => {
        const isDone = i < done;
        return (
          <View key={name} className="flex-1 items-center gap-2">
            <View
              className={`h-6 w-6 items-center justify-center rounded-full ${
                isDone ? "bg-[#A3E635]" : "border-2 border-gray-300 bg-white"
              }`}
            >
              <Check size={14} color={isDone ? "#1A1A1A" : "#D1D5DB"} strokeWidth={isDone ? 3.5 : 2.5} />
            </View>
            <Text className={`text-[13px] font-bold ${isDone ? "text-[#1A1A1A]" : "text-gray-400"}`}>{name}</Text>
          </View>
        );
      })}
    </View>
  );
}

function Brief({ order, bottom, onPress }: { order: OrderResponse; bottom: number; onPress: () => void }) {
  const { goesTo, done } = STAGES[stageOf(order)];
  const toStore = goesTo === "store";
  const items = (order.orderItems ?? []).reduce((sum, item) => sum + item.quantity, 0);
  return (
    <Pressable onPress={onPress} accessibilityHint="Shows all of the order">
      <Title order={order} aside={<StageHint order={order} />} />
      <View className="gap-5 px-6 pt-4" style={{ paddingBottom: bottom }}>
        <Steps done={done} />
        <View className="gap-1 px-2">
          <View className="flex-row items-center gap-2">
            <Text numberOfLines={1} className="shrink text-base font-bold tracking-tight text-[#1A1A1A]">
              {toStore ? (order.restaurant?.name ?? "The store") : "Deliver to the customer"}
            </Text>
            <Text numberOfLines={1} className="text-[13px] font-medium text-gray-400">
              • {items > 0 ? `${count(items, "item")} • ` : ""}
              {paymentOf(order.paymentMethod)}
            </Text>
          </View>
          <Text numberOfLines={1} className="text-[13px] text-gray-400">
            {toStore ? order.restaurant?.address : order.deliveryAddress}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

interface MainProps {
  order: OrderResponse;
  bottom: number;
  onDetails: () => void;
  /** The slider is through. */
  onStep: () => void;
}

function Main({ order, bottom, onDetails, onStep }: MainProps) {
  const { refresh } = useLiveOrders();
  const [isBusy, setIsBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const stage = stageOf(order);
  const isWaiting = stage === "DRIVER_ASSIGNED";
  const isServerBusy = isWorking(order);

  const goOn = async () => {
    const step = NEXT_STEP[stage];
    if (!step || isBusy) return;
    onStep();
    setIsBusy(true);
    try {
      await step(order.id);
      await refresh();
    } catch (error) {
      sileo.error({ title: "Could not update the order", description: getErrorMessage(error) });
      // The slider starts again
      setAttempt((n) => n + 1);
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <View>
      <Title
        order={order}
        aside={
          <View className="rounded-full bg-gray-200/50 px-3 py-1.5">
            <Text className="text-sm font-bold text-[#555555]">{paymentOf(order.paymentMethod)}</Text>
          </View>
        }
      />
      <View className="gap-5 px-5 pt-5" style={{ paddingBottom: bottom }}>
        <StageCard order={order} onDetails={onDetails} />
        <View className="px-1">
          <RouteLines order={order} only={isWaiting ? undefined : STAGES[stage].goesTo} />
        </View>
        <EarningLine order={order} />
        <View className="flex-row gap-2">
          <Action icon={Package} label="Details" onPress={onDetails} />
          <Action icon={Phone} label="Call customer" onPress={() => call(order.customer?.phoneNumber)} />
          <Action icon={Compass} label="Directions" onPress={() => showTheWay(order)} />
        </View>
        <SwipeSlider
          key={`${stage}:${attempt}`}
          text={isServerBusy ? "Processing the order" : STAGES[stage].slide}
          type={isWaiting ? "warning" : "success"}
          isDisabled={isWaiting || isServerBusy || isBusy}
          onComplete={() => void goOn()}
        />
      </View>
    </View>
  );
}

const Action = ({ icon: Icon, label, onPress }: { icon: LucideIcon; label: string; onPress: () => void }) => (
  <Pressable onPress={onPress} accessibilityRole="button" className="flex-1 items-center gap-2 active:scale-95">
    <View className="h-10 w-10 items-center justify-center rounded-2xl border-2 border-gray-200 bg-gray-200/70">
      <Icon size={20} color="#6B7280" />
    </View>
    <Text numberOfLines={1} className="text-[14px] font-bold tracking-tight text-gray-600">
      {label}
    </Text>
  </Pressable>
);

const styles = StyleSheet.create({
  place: { position: "absolute", top: 0, left: 0, right: 0 },
  aside: { left: 20, right: undefined, width: PANEL_WIDTH },
  panel: { boxShadow: "0 -8px 30px rgba(0,0,0,0.12)" },
  buttons: { position: "absolute", top: -152, left: 16, right: 16 },
  customer: { position: "absolute", top: -80, left: 0, right: 0 },
  layer: { position: "absolute", top: 0, left: 0, right: 0 },
});
