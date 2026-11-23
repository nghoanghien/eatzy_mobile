import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { MotiView, Pressable, haptic } from "@repo/ui";
import { niceMax } from "./chart";

interface BarChartProps {
  bars: { label: string; value: number }[];
  /** In the bubble over the bar that was tapped. */
  describe: (bar: { label: string; value: number }) => string;
  /** The label of every so many bars. */
  every?: number;
  height?: number;
}

const STEPS = 4;
const AXIS = 28;

/** How often something happened in each part of the day. A tap on a bar tells its number. */
export function BarChart({ bars, describe, every = 1, height = 200 }: BarChartProps) {
  const [picked, setPicked] = useState<number | null>(null);
  const max = niceMax(Math.max(0, ...bars.map(({ value }) => value)), STEPS);
  const bar = picked === null ? null : bars[picked];
  return (
    <View
      accessible
      accessibilityLabel={bars
        .filter(({ value }) => value > 0)
        .map(describe)
        .join(", ")}
    >
      <View style={{ height }}>
        {Array.from({ length: STEPS + 1 }, (_, i) => (
          <View key={i} style={[styles.line, { bottom: (i / STEPS) * (height - 16) }]}>
            <Text className="w-6 text-[10px] font-semibold text-gray-400">{(max / STEPS) * i}</Text>
            <View className="h-px flex-1 bg-gray-100" />
          </View>
        ))}
        <View className="absolute right-0 flex-row items-end" style={[styles.bars, { height: height - 16 }]}>
          {bars.map(({ label, value }, i) => (
            <Pressable
              key={label}
              onPress={() => {
                haptic.selection();
                setPicked((now) => (now === i ? null : i));
              }}
              className="h-full flex-1 justify-end px-px"
            >
              <MotiView
                from={{ height: 0 }}
                animate={{ height: (value / max) * (height - 16) }}
                transition={{ type: "timing", duration: 500, delay: i * 12 }}
                style={styles.bar}
                className={picked === i ? "bg-lime-500" : "bg-[#1A1A1A]"}
              />
            </Pressable>
          ))}
        </View>
        {bar ? (
          <View pointerEvents="none" className="absolute right-0 top-0 rounded-2xl bg-[#1A1A1A] px-3 py-2">
            <Text className="text-xs font-bold text-white">{describe(bar)}</Text>
          </View>
        ) : null}
      </View>
      <View className="mt-1 flex-row" style={styles.labels}>
        {bars.map(({ label }, i) =>
          i % every === 0 ? (
            <Text key={label} className="text-[10px] font-semibold text-gray-400" style={{ flex: every }}>
              {label}
            </Text>
          ) : null,
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { position: "absolute", left: 0, right: 0, height: 16, flexDirection: "row", alignItems: "center" },
  bars: { left: AXIS, bottom: 8 },
  bar: { borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  labels: { marginLeft: AXIS },
});
