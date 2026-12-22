import React, { useEffect, useMemo, useState, type ReactNode } from "react";
import { View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  scrollTo,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from "react-native-reanimated";

interface OrderPanelProps {
  /** How far it is pulled down: 0 when it is open. */
  y: SharedValue<number>;
  height: number;
  /** Where it rests while it is not open. */
  restY: number;
  /** Below what is in it. */
  bottom: number;
  children: ReactNode;
}

const SPRING = { stiffness: 300, damping: 30 };
/** The finger has to go this far, or be about to, for the panel to turn. */
const TURN = 60;
const THROW_SECONDS = 0.12;
/** The panel gives a little below its place. Web: `dragElastic={0.1}`. */
const ELASTIC = 0.1;

/**
 * The order over the map, to pull up and down. While it is down, a finger anywhere on it moves it and what is in it
 * stays at the top. Once it is open the content scrolls, and only a pull from its very top takes the panel along.
 */
export function OrderPanel({ y, height, restY, bottom, children }: OrderPanelProps) {
  const scroll = useAnimatedRef<Animated.ScrollView>();
  const scrollY = useSharedValue(0);
  const isOpen = useSharedValue(false);
  const isDragging = useSharedValue(false);
  /** Where the panel and the finger were when it took hold. */
  const from = useSharedValue({ y: 0, finger: 0 });
  // Only this panel renders for it, not the map and the order
  const [canScroll, setCanScroll] = useState(false);

  useEffect(() => {
    isOpen.value = false;
    setCanScroll(false);
    y.value = withSpring(restY, SPRING);
  }, [isOpen, restY, y]);

  // Out of sight again for the next visit, but not before the page around it is gone
  useEffect(
    () => () => {
      y.value = height;
    },
    [height, y],
  );

  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
    // The list takes the finger as well, and may only move once the panel stands still
    if (isDragging.value && e.contentOffset.y > 0) scrollTo(scroll, 0, 0, false);
  });

  const { onHandle, onContent } = useMemo(() => {
    const makePan = (isHandle: boolean) =>
      Gesture.Pan()
        .activeOffsetY([-6, 6])
        .failOffsetX([-24, 24])
        .onStart((e) => {
          from.value = { y: y.value, finger: e.translationY };
          isDragging.value = isHandle || !isOpen.value;
        })
        .onUpdate((e) => {
          if (!isDragging.value) {
            if (scrollY.value > 0 || e.translationY <= from.value.finger) {
              from.value = { y: y.value, finger: e.translationY };
              return;
            }
            isDragging.value = true;
          }
          const next = from.value.y + e.translationY - from.value.finger;
          // Higher than open would show the map below it
          y.value = next > restY ? restY + (next - restY) * ELASTIC : Math.max(0, next);
        })
        .onEnd((e) => {
          if (!isDragging.value) return;
          isDragging.value = false;
          const way = e.translationY - from.value.finger + e.velocityY * THROW_SECONDS;
          const opens = isOpen.value ? way < TURN : way < -TURN;
          isOpen.value = opens;
          y.value = withSpring(opens ? 0 : restY, { ...SPRING, overshootClamping: opens });
          if (!opens && scrollY.value > 0) scrollTo(scroll, 0, 0, true);
          runOnJS(setCanScroll)(opens);
        });
    const list = Gesture.Native();
    return { onHandle: makePan(true), onContent: Gesture.Simultaneous(makePan(false), list) };
  }, [from, isDragging, isOpen, restY, scroll, scrollY, y]);

  const place = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <Animated.View
      style={[place, { height, boxShadow: "0 -20px 80px rgba(0,0,0,0.2)" }]}
      className="absolute inset-x-0 bottom-0 z-30 rounded-t-[46px] bg-[#F7F7F7]"
    >
      <GestureDetector gesture={onHandle}>
        <View className="h-8 w-full items-center justify-center pt-2">
          <View className="h-1.5 w-12 rounded-full bg-gray-200" />
        </View>
      </GestureDetector>
      <GestureDetector gesture={onContent}>
        <Animated.ScrollView
          ref={scroll}
          onScroll={onScroll}
          scrollEventThrottle={16}
          overScrollMode="never"
          bounces={false}
          scrollEnabled={canScroll}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ padding: 12, paddingTop: 0, paddingBottom: bottom }}
        >
          {children}
        </Animated.ScrollView>
      </GestureDetector>
    </Animated.View>
  );
}
