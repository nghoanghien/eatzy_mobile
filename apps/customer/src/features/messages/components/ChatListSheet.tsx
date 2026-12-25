import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Distance from the top of the page while the recent orders are visible (web value). */
const REST = 325;
const SPRING = { stiffness: 350, damping: 35 };

/**
 * Sheet that slides up over the recent orders. At rest a drag anywhere moves it; once open its
 * content scrolls, and pulling down from the very top brings it back.
 */
export function ChatListSheet({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const [isOpen, setIsOpen] = useState(false);
  const y = useSharedValue(REST);
  const startY = useSharedValue(REST);
  const scrollY = useSharedValue(0);
  // Part of the drag that was spent scrolling the list back to its top
  const spent = useSharedValue(0);

  const scroll = Gesture.Native();
  const pan = Gesture.Pan()
    .activeOffsetY([-10, 10])
    .simultaneousWithExternalGesture(scroll)
    .onStart(() => {
      startY.value = y.value;
      spent.value = 0;
    })
    .onUpdate((e) => {
      if (startY.value === 0 && scrollY.value > 0) {
        spent.value = e.translationY;
        return;
      }
      const next = startY.value + e.translationY - spent.value;
      // Small give past the ends, like the web's elastic drag
      y.value = next < 0 ? 0 : next > REST ? REST + (next - REST) * 0.1 : next;
    })
    .onEnd((e) => {
      const moved = y.value - startY.value;
      if (moved === 0) return;
      const open = moved < -30 || e.velocityY < -200 || (startY.value === 0 && moved <= 30 && e.velocityY <= 200);
      y.value = withSpring(open ? 0 : REST, SPRING);
      runOnJS(setIsOpen)(open);
    });

  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });
  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.sheet, { top: insets.top }, sheetStyle]}>
        <View className="w-full h-8 items-center justify-center pt-2">
          <View className="w-12 h-1.5 bg-gray-200/80 rounded-full" />
        </View>
        <GestureDetector gesture={scroll}>
          <Animated.ScrollView
            scrollEnabled={isOpen}
            onScroll={onScroll}
            scrollEventThrottle={16}
            overScrollMode="never"
            bounces={false}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
          >
            {children}
          </Animated.ScrollView>
        </GestureDetector>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#FCFCFC",
    borderTopLeftRadius: 46,
    borderTopRightRadius: 46,
    borderTopWidth: 1,
    borderColor: "rgba(255,255,255,0.5)",
    boxShadow: "0 -10px 40px rgba(0,0,0,0.12)",
    overflow: "hidden",
  },
});
