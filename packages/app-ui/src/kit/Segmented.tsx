import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { Pressable, playUiSound } from "@repo/ui";

export interface Segment<T extends string> {
  id: T;
  label: string;
  count?: number;
  /** Of the number, while its part is open. */
  badge?: { back: string; front: string };
}

interface SegmentedProps<T extends string> {
  segments: readonly Segment<T>[];
  value: T;
  onChange: (id: T) => void;
  /** Right at the tap, one frame ahead of `onChange`: for what moves without React. */
  onTap?: (id: T) => void;
}

const MOVE = { duration: 300, easing: Easing.bezier(0.4, 0, 0.2, 1) };
const FRAME = 6;

/** Two to four parts of a page next to each other, with a black pill that slides to the one that is open. */
export function Segmented<T extends string>({ segments, value, onChange, onTap }: SegmentedProps<T>) {
  const [width, setWidth] = useState(0);
  const at = segments.findIndex(({ id }) => id === value);
  const place = useSharedValue(at);
  useEffect(() => {
    place.value = withTiming(at, MOVE);
  }, [at, place]);
  const step = Math.max(0, width - 2 * FRAME) / segments.length;
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: place.value * step }] }), [step]);

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessibilityRole="tablist"
      className="flex-row rounded-3xl border-2 border-white bg-slate-50 p-1"
      style={styles.frame}
    >
      {width > 0 ? <Animated.View style={[styles.pill, { width: step }, pill]} /> : null}
      {segments.map(({ id, label, count, badge }, i) => {
        const isOn = id === value;
        return (
          <Pressable
            key={id}
            onPress={() => {
              if (isOn) return;
              playUiSound("tap");
              // Moves with the tap, before the list has changed
              place.value = withTiming(i, MOVE);
              onTap?.(id);
              requestAnimationFrame(() => onChange(id));
            }}
            accessibilityRole="tab"
            accessibilityLabel={count === undefined ? label : `${label}, ${count}`}
            accessibilityState={{ selected: isOn }}
            className="h-10 flex-1 flex-row items-center justify-center gap-1.5"
          >
            <Text numberOfLines={1} className={`text-xs ${isOn ? "font-bold text-white" : "font-bold text-gray-500"}`}>
              {label}
            </Text>
            {count === undefined ? null : (
              <View
                className="rounded-lg px-1.5 py-0.5"
                style={{ backgroundColor: isOn ? (badge?.back ?? "#84CC16") : "#F3F4F6" }}
              >
                <Text
                  className="text-[10px] font-black leading-[14px]"
                  style={{ color: isOn ? (badge?.front ?? "#FFFFFF") : "#6B7280" }}
                >
                  {count}
                </Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { boxShadow: "inset 0 0 20px rgba(0,0,0,0.09)" },
  pill: {
    position: "absolute",
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: 18,
    backgroundColor: "#1A1A1A",
    boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)",
  },
});
