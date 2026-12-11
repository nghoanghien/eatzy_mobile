import React, { Fragment, useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { Pressable, playUiSound } from "@repo/ui";

interface LineTabsProps<T extends string> {
  tabs: readonly { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}

const MOVE = { duration: 260, easing: Easing.bezier(0.4, 0, 0.2, 1) };

/** Parts of a page as words with a stroke between them. A thin line slides to below the one that is open. */
export function LineTabs<T extends string>({ tabs, value, onChange }: LineTabsProps<T>) {
  const places = useRef(new Map<T, { x: number; width: number }>());
  const [isReady, setIsReady] = useState(false);
  const x = useSharedValue(0);
  const width = useSharedValue(0);
  const slide = (id: T) => {
    const place = places.current.get(id);
    if (!place) return;
    x.value = withTiming(place.x, MOVE);
    width.value = withTiming(place.width, MOVE);
  };
  useEffect(() => {
    if (isReady) slide(value);
    // `slide` only moves the line
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady, value]);
  const line = useAnimatedStyle(() => ({ width: width.value, transform: [{ translateX: x.value }] }));

  return (
    <View className="flex-row items-center" style={styles.row} accessibilityRole="tablist">
      {tabs.map(({ id, label }, i) => {
        const isOn = id === value;
        return (
          <Fragment key={id}>
            {i > 0 ? <View className="h-3.5 w-px bg-gray-300" /> : null}
            <Pressable
              onPress={() => {
                if (isOn) return;
                playUiSound("tap");
                // Moves with the tap, before the page has changed
                slide(id);
                requestAnimationFrame(() => onChange(id));
              }}
              onLayout={({ nativeEvent: { layout } }) => {
                const inset = 8;
                const place = { x: layout.x + inset, width: layout.width - 2 * inset };
                places.current.set(id, place);
                if (id === value) {
                  x.value = place.x;
                  width.value = place.width;
                }
                if (places.current.size === tabs.length) setIsReady(true);
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: isOn }}
              className="h-full flex-1 items-center justify-center active:opacity-60"
            >
              <Text
                numberOfLines={1}
                className={`text-[13px] tracking-tight ${isOn ? "font-bold text-[#1A1A1A]" : "font-medium text-gray-400"}`}
              >
                {label}
              </Text>
            </Pressable>
          </Fragment>
        );
      })}
      <Animated.View pointerEvents="none" style={[styles.line, line]} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { height: 38 },
  line: { position: "absolute", left: 0, bottom: 2, height: 1.5, borderRadius: 1, backgroundColor: "#1A1A1A" },
});
