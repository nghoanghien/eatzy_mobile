import React, { useCallback, useEffect, useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue } from "react-native-reanimated";

interface PriceRangeSliderProps {
  min: number;
  max: number;
  value: [number, number];
  onChange: (value: [number, number]) => void;
  /** Normalised histogram bars rendered above the track. */
  histogram?: number[];
}

const THUMB = 28;
const STEP = 5000;

/** Dual-thumb price slider with a distribution histogram (web: custom mouse-driven range track). */
export default function PriceRangeSlider({ min, max, value, onChange, histogram = [] }: PriceRangeSliderProps) {
  const [width, setWidth] = useState(0);
  const usable = Math.max(width - THUMB, 1);
  const minX = useSharedValue(0);
  const maxX = useSharedValue(0);
  const startMin = useSharedValue(0);
  const startMax = useSharedValue(0);

  const toX = useCallback((v: number) => ((v - min) / (max - min)) * usable, [min, max, usable]);
  const toValue = useCallback(
    (x: number) => Math.round((min + (x / usable) * (max - min)) / STEP) * STEP,
    [min, max, usable]
  );

  // Sync thumbs when the value changes from outside (reset / opening)
  useEffect(() => {
    minX.value = toX(value[0]);
    maxX.value = toX(value[1]);
  }, [value, toX, minX, maxX]);

  const commit = useCallback(
    (lo: number, hi: number) => onChange([Math.max(min, toValue(lo)), Math.min(max, toValue(hi))]),
    [onChange, toValue, min, max]
  );

  const minPan = Gesture.Pan()
    .onStart(() => {
      startMin.value = minX.value;
    })
    .onUpdate((e) => {
      minX.value = Math.min(Math.max(startMin.value + e.translationX, 0), maxX.value);
      runOnJS(commit)(minX.value, maxX.value);
    });

  const maxPan = Gesture.Pan()
    .onStart(() => {
      startMax.value = maxX.value;
    })
    .onUpdate((e) => {
      maxX.value = Math.max(Math.min(startMax.value + e.translationX, usable), minX.value);
      runOnJS(commit)(minX.value, maxX.value);
    });

  const minStyle = useAnimatedStyle(() => ({ transform: [{ translateX: minX.value }] }));
  const maxStyle = useAnimatedStyle(() => ({ transform: [{ translateX: maxX.value }] }));
  const rangeStyle = useAnimatedStyle(() => ({
    left: minX.value + THUMB / 2,
    width: Math.max(maxX.value - minX.value, 0),
  }));

  const loPct = ((value[0] - min) / (max - min)) * 100;
  const hiPct = ((value[1] - min) / (max - min)) * 100;
  const peak = Math.max(...histogram, 1);

  return (
    <View onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
      {histogram.length > 0 && (
        <View className="flex-row items-end h-14 mb-2 gap-[2px]">
          {histogram.map((h, i) => {
            const pct = (i / (histogram.length - 1)) * 100;
            const inRange = pct >= loPct && pct <= hiPct;
            return (
              <View
                key={i}
                className={`flex-1 rounded-t-sm ${inRange ? "bg-primary" : "bg-gray-200"}`}
                style={{ height: `${(h / peak) * 100}%` }}
              />
            );
          })}
        </View>
      )}

      <View style={{ height: THUMB, justifyContent: "center" }}>
        <View className="h-1.5 rounded-full bg-gray-200 mx-[14px]" />
        <Animated.View className="absolute h-1.5 rounded-full bg-primary" style={rangeStyle} />
        <GestureDetector gesture={minPan}>
          <Animated.View
            className="absolute rounded-full bg-white border-2 border-primary"
            style={[{ width: THUMB, height: THUMB, shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 4, elevation: 4 }, minStyle]}
          />
        </GestureDetector>
        <GestureDetector gesture={maxPan}>
          <Animated.View
            className="absolute rounded-full bg-white border-2 border-primary"
            style={[{ width: THUMB, height: THUMB, shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 4, elevation: 4 }, maxStyle]}
          />
        </GestureDetector>
      </View>
    </View>
  );
}
