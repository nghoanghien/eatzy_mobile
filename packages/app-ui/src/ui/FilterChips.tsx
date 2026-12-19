import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { Pressable, type LucideIcon } from "@repo/ui";

/** Tailwind `transition-all` */
const TURN = { duration: 150, easing: Easing.bezier(0.4, 0, 0.2, 1), useNativeDriver: true };

export interface FilterChip<T extends string> {
  value: T;
  label: string;
  icon: LucideIcon;
  /** Behind it while it is the chosen one. */
  color: string;
}

interface FilterChipsProps<T extends string> {
  chips: readonly FilterChip<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Where there is room for it, on a tablet. */
  isLarge?: boolean;
}

/**
 * One out of a few. The colours change with the tap, on the native driver; the page hears of it
 * one frame later. It should have shapes to show first (`useSettled`), for a list drawn at once would hold them up.
 */
export function FilterChips<T extends string>({ chips, value, onChange, isLarge = false }: FilterChipsProps<T>) {
  const [lights] = useState(() => new Map(chips.map((c) => [c.value, new Animated.Value(c.value === value ? 1 : 0)])));
  const chosen = useRef(value);
  const light = (next: T) => {
    chosen.current = next;
    lights.forEach((shown, of) => Animated.timing(shown, { ...TURN, toValue: of === next ? 1 : 0 }).start());
  };
  // Changed by something else than a tap
  useEffect(() => {
    if (chosen.current !== value) light(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <View className="flex-row gap-2">
      {chips.map(({ value: of, label, icon: Icon, color }) => (
        <Pressable
          key={of}
          sound="tap"
          onPress={() => {
            if (chosen.current === of) return;
            light(of);
            requestAnimationFrame(() => chosen.current === of && onChange(of));
          }}
          accessibilityRole="button"
          accessibilityState={{ selected: of === value }}
          className="overflow-hidden rounded-full bg-gray-200 active:scale-95"
        >
          <Face icon={Icon} label={label} ink="#4B5563" isLarge={isLarge} />
          <Animated.View
            style={[StyleSheet.absoluteFill, { backgroundColor: color, opacity: lights.get(of) }]}
            importantForAccessibility="no-hide-descendants"
          >
            <Face icon={Icon} label={label} ink="#FFFFFF" isLarge={isLarge} />
          </Animated.View>
        </Pressable>
      ))}
    </View>
  );
}

interface FaceProps {
  icon: LucideIcon;
  label: string;
  ink: string;
  isLarge: boolean;
}

const Face = ({ icon: Icon, label, ink, isLarge }: FaceProps) => (
  <View className={`flex-row items-center gap-2 ${isLarge ? "h-11 px-5" : "px-4 py-2"}`}>
    <Icon size={isLarge ? 16 : 14} color={ink} strokeWidth={2.4} />
    <Text className={`font-bold ${isLarge ? "text-sm" : "text-[11px]"}`} style={{ color: ink }}>
      {label}
    </Text>
  </View>
);
