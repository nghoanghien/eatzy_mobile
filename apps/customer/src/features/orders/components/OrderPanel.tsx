import React, { useEffect, useMemo, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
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
  /** On screen. Else it goes down out of sight, to come up again the next time. */
  isShown: boolean;
  /** Changes with what is in it, which is then shown from its top. */
  contentKey?: number;
  children: ReactNode;
}

const SPRING = { stiffness: 300, damping: 30 };
/** The finger has to go this far, or be about to, for the panel to turn. */
const TURN = 60;
const THROW_SECONDS = 0.12;
/** The panel gives a little below its place. Web: `dragElastic={0.1}`. */
const ELASTIC = 0.1;
/** From here on a finger moves, and is not a tap. Less than the lists of Android need: this has to be decided first. */
const SLOP = 6;
/** The page around it has left by then. */
const AWAY_MS = 400;

const SHADOW_ROOM = 100;
const styles = StyleSheet.create({
  shadow: { position: "absolute", top: -SHADOW_ROOM, left: 0, right: 0, height: SHADOW_ROOM + 60, overflow: "hidden" },
  edge: {
    position: "absolute",
    top: SHADOW_ROOM,
    left: 0,
    right: 0,
    height: 400,
    borderTopLeftRadius: 46,
    borderTopRightRadius: 46,
    backgroundColor: "#F7F7F7",
    boxShadow: "0 -20px 80px rgba(0,0,0,0.2)",
  },
});

/**
 * The order over the map, to pull up and down. While it is down, a finger anywhere on it moves it. Once it is open the
 * content scrolls, and only a pull from its very top takes the panel along. A finger does one of the two, never both:
 * that is settled before either of them moves, so the content cannot run on while the panel is pulled down.
 */
export function OrderPanel(props: OrderPanelProps) {
  const { y, height, restY, bottom, isShown, contentKey, children } = props;
  const scroll = useAnimatedRef<Animated.ScrollView>();
  const scrollY = useSharedValue(0);
  const isOpen = useSharedValue(false);
  const isDragging = useSharedValue(false);
  /** Where the panel and the finger were when it took hold. */
  const from = useSharedValue({ y: 0, finger: 0 });
  const touch = useSharedValue({ x: 0, y: 0 });
  // Only this panel renders for it, not the map and the order
  const [canScroll, setCanScroll] = useState(false);

  useEffect(() => {
    if (isShown) {
      y.value = withSpring(restY, SPRING);
      return;
    }
    const timer = setTimeout(() => {
      isOpen.value = false;
      setCanScroll(false);
      y.value = height;
      scroll.current?.scrollTo({ y: 0, animated: false });
    }, AWAY_MS);
    return () => clearTimeout(timer);
  }, [height, isOpen, isShown, restY, scroll, y]);
  useEffect(() => scroll.current?.scrollTo({ y: 0, animated: false }), [contentKey, scroll]);

  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });

  const { onHandle, onContent } = useMemo(() => {
    const makePan = (isHandle: boolean) =>
      Gesture.Pan()
        .manualActivation(true)
        .onTouchesDown((e) => {
          const finger = e.allTouches[0];
          if (e.numberOfTouches === 1 && finger) touch.value = { x: finger.absoluteX, y: finger.absoluteY };
        })
        .onTouchesMove((e, manager) => {
          const finger = e.allTouches[0];
          if (isDragging.value || !finger) return;
          const dx = Math.abs(finger.absoluteX - touch.value.x);
          const dy = finger.absoluteY - touch.value.y;
          if (dx < SLOP && Math.abs(dy) < SLOP) return;
          const isMine = isHandle || !isOpen.value || (dy > 0 && scrollY.value <= 1);
          if (isMine && Math.abs(dy) >= dx) manager.activate();
          else manager.fail();
        })
        .onStart((e) => {
          from.value = { y: y.value, finger: e.translationY };
          isDragging.value = true;
        })
        .onUpdate((e) => {
          const next = from.value.y + e.translationY - from.value.finger;
          // Higher than open would show the map below it
          y.value = next > restY ? restY + (next - restY) * ELASTIC : Math.max(0, next);
        })
        .onEnd((e) => {
          isDragging.value = false;
          const way = e.translationY - from.value.finger + e.velocityY * THROW_SECONDS;
          const opens = isOpen.value ? way < TURN : way < -TURN;
          isOpen.value = opens;
          y.value = withSpring(opens ? 0 : restY, { ...SPRING, overshootClamping: opens });
          runOnJS(setCanScroll)(opens);
        })
        .onFinalize(() => {
          // Taken away by the system: back to where it was
          if (!isDragging.value) return;
          isDragging.value = false;
          y.value = withSpring(isOpen.value ? 0 : restY, SPRING);
        });
    const list = Gesture.Native();
    return { onHandle: makePan(true), onContent: Gesture.Exclusive(makePan(false), list) };
  }, [from, isDragging, isOpen, restY, scrollY, touch, y]);

  const place = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <Animated.View
      style={[place, { height }]}
      className="absolute inset-x-0 bottom-0 z-30 rounded-t-[46px] bg-[#F7F7F7]"
    >
      {/* Drawn once: as wide as it is, the shadow held up every frame of the panel and of the page */}
      <View renderToHardwareTextureAndroid pointerEvents="none" style={styles.shadow}>
        <View style={styles.edge} />
      </View>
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
