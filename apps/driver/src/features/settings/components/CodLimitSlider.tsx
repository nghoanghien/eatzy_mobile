import React, { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { haptic } from "@repo/ui";

interface CodLimitSliderProps {
  min?: number;
  max?: number;
  step?: number;
  value: number;
  onChange: (value: number) => void;
  minLabel?: string;
  maxLabel?: string;
}

const THUMB = 26;

/**
 * Single-thumb native range slider.
 * Supports both drag and tap-to-seek on the track.
 */
export default function CodLimitSlider({
  min = 100_000,
  max = 5_000_000,
  step = 100_000,
  value,
  onChange,
  minLabel = "100.000₫",
  maxLabel = "5.000.000₫",
}: CodLimitSliderProps) {
  const [width, setWidth] = useState(0);
  const usable = Math.max(width - THUMB, 1);

  const thumbX = useSharedValue(0);
  const startX = useSharedValue(0);

  const toX = useCallback(
    (v: number) => {
      const clamped = Math.min(Math.max(v, min), max);
      return ((clamped - min) / (max - min)) * usable;
    },
    [min, max, usable]
  );

  const toValue = useCallback(
    (x: number) => {
      const raw = min + (x / usable) * (max - min);
      const stepped = Math.round(raw / step) * step;
      return Math.min(Math.max(stepped, min), max);
    },
    [min, max, step, usable]
  );

  useEffect(() => {
    thumbX.value = toX(value);
  }, [value, toX, thumbX]);

  const commit = useCallback(
    (x: number, withHaptic = false) => {
      const next = toValue(x);
      if (next !== value) {
        if (withHaptic) haptic.selection();
        onChange(next);
      }
    },
    [onChange, toValue, value]
  );

  const panGesture = Gesture.Pan()
    .onStart(() => {
      startX.value = thumbX.value;
    })
    .onUpdate((e) => {
      const nextX = Math.min(Math.max(startX.value + e.translationX, 0), usable);
      thumbX.value = nextX;
      runOnJS(commit)(nextX, false);
    })
    .onEnd(() => {
      runOnJS(haptic.selection)();
    });

  const tapGesture = Gesture.Tap().onEnd((e) => {
    const nextX = Math.min(Math.max(e.x - THUMB / 2, 0), usable);
    thumbX.value = nextX;
    runOnJS(commit)(nextX, true);
  });

  const composedGesture = Gesture.Race(panGesture, tapGesture);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: thumbX.value }],
  }));

  const fillStyle = useAnimatedStyle(() => ({
    width: thumbX.value + THUMB / 2,
  }));

  return (
    <View>
      <GestureDetector gesture={composedGesture}>
        <View
          onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
          style={{ height: THUMB + 12, justifyContent: "center" }}
        >
          {/* Track background */}
          <View className="h-2 rounded-full bg-gray-200 mx-[14px]" />
          {/* Filled active track */}
          <Animated.View
            className="absolute left-0 h-2 rounded-full bg-primary"
            style={fillStyle}
          />
          {/* Draggable thumb */}
          <Animated.View
            style={[styles.thumb, thumbStyle]}
            className="absolute rounded-full bg-white border-4 border-primary"
          />
        </View>
      </GestureDetector>

      <View className="flex-row justify-between mt-3 px-1">
        <Text className="text-xs font-bold text-gray-300 uppercase tracking-widest">
          {minLabel}
        </Text>
        <Text className="text-xs font-bold text-gray-300 uppercase tracking-widest">
          {maxLabel}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  thumb: {
    width: THUMB,
    height: THUMB,
    boxShadow: "0 4px 10px rgba(0,0,0,0.1)",
  },
});
