import React, { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from "react-native-svg";
import { runOnJS } from "react-native-reanimated";
import { haptic } from "@repo/ui";
import { areaOf, curveOf, niceMax } from "./chart";

export interface ChartPoint {
  label: string;
  value: number;
}

interface AreaChartProps {
  id: string;
  points: ChartPoint[];
  color: string;
  height?: number;
  /** Beside the lines of the grid. */
  formatAxis: (value: number) => string;
  /** In the bubble over the day under the finger. */
  formatValue: (value: number) => string;
  /** What the points are. Needed next to another line. */
  name?: string;
  /** Another measure of the same days, as a dashed line. */
  other?: { name: string; color: string; values: number[] };
}

const AXIS = 40;
const TOP = 12;
const BOTTOM = 26;
const RIGHT = 10;
const STEPS = 4;
const BUBBLE = 132;

/** One measure over time. A finger on it shows the day below, and the value of that day. */
export function AreaChart({ id, points, color, height = 220, formatAxis, formatValue, name, other }: AreaChartProps) {
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);

  const plot = useMemo(() => {
    const max = niceMax(Math.max(0, ...points.map((p) => p.value), ...(other?.values ?? [])), STEPS);
    const inner = Math.max(0, width - AXIS - RIGHT);
    const floor = height - BOTTOM;
    const xOf = (i: number) => AXIS + (points.length > 1 ? (i / (points.length - 1)) * inner : inner / 2);
    const yOf = (value: number) => floor - (value / max) * (floor - TOP);
    const spots = points.map((p, i) => ({ x: xOf(i), y: yOf(p.value) }));
    return {
      spots,
      dashes: curveOf((other?.values ?? []).map((value, i) => ({ x: xOf(i), y: yOf(value) }))),
      floor,
      line: curveOf(spots),
      area: areaOf(spots, floor),
      grid: Array.from({ length: STEPS + 1 }, (_, i) => ({ value: (max / STEPS) * i, y: yOf((max / STEPS) * i) })),
      step: points.length > 1 ? inner / (points.length - 1) : inner,
    };
  }, [height, other, points, width]);

  const gesture = useMemo(() => {
    const pick = (x: number) => {
      const i = Math.min(points.length - 1, Math.max(0, Math.round((x - AXIS) / Math.max(1, plot.step))));
      setPicked((before) => {
        if (before !== i) haptic.selection();
        return i;
      });
    };
    const drop = () => setPicked(null);
    // Sideways only: up and down goes on scrolling the page
    const pan = Gesture.Pan()
      .activeOffsetX([-8, 8])
      .failOffsetY([-12, 12])
      .onStart((e) => runOnJS(pick)(e.x))
      .onUpdate((e) => runOnJS(pick)(e.x))
      .onEnd(() => runOnJS(drop)());
    const tap = Gesture.Tap().onEnd((e) => runOnJS(pick)(e.x));
    return Gesture.Exclusive(pan, tap);
  }, [plot.step, points.length]);

  const spot = picked === null ? null : plot.spots[picked];
  const point = picked === null ? null : points[picked];
  // As many days as fit without touching each other, the last one always among them
  const every = Math.max(1, Math.ceil(points.length / Math.max(1, Math.floor((width - AXIS) / 52))));

  const chart = (
    <GestureDetector gesture={gesture}>
      <View
        style={{ height }}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        accessible
        accessibilityLabel={points.map((p) => `${p.label}: ${formatValue(p.value)}`).join(", ")}
      >
        {width > 0 && points.length > 0 ? (
          <>
            <Svg width={width} height={height}>
              <Defs>
                <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={color} stopOpacity={0.22} />
                  <Stop offset="1" stopColor={color} stopOpacity={0} />
                </LinearGradient>
              </Defs>
              {plot.grid.map(({ value, y }) => (
                <Line key={value} x1={AXIS} x2={width - RIGHT} y1={y} y2={y} stroke="#F0F1F3" strokeWidth={1} />
              ))}
              <Path d={plot.area} fill={`url(#${id})`} />
              {other ? (
                <Path d={plot.dashes} stroke={other.color} strokeWidth={1.5} strokeDasharray="5 5" fill="none" />
              ) : null}
              <Path d={plot.line} stroke={color} strokeWidth={2} strokeLinecap="round" fill="none" />
              {spot ? (
                <>
                  <Line x1={spot.x} x2={spot.x} y1={TOP} y2={plot.floor} stroke="#9CA3AF" strokeWidth={1} />
                  <Circle cx={spot.x} cy={spot.y} r={6} fill={color} stroke="#FFFFFF" strokeWidth={2} />
                </>
              ) : null}
            </Svg>
            {plot.grid.map(({ value, y }) => (
              <Text
                key={value}
                className="absolute left-0 text-[10px] font-semibold text-gray-400"
                style={{ top: y - 8 }}
              >
                {formatAxis(value)}
              </Text>
            ))}
            {points.map((p, i) =>
              (points.length - 1 - i) % every === 0 ? (
                <Text
                  key={p.label}
                  className="absolute bottom-0 text-center text-[10px] font-semibold text-gray-400"
                  style={[styles.day, { left: Math.min(width - 48, plot.spots[i]!.x - 24) }]}
                >
                  {p.label}
                </Text>
              ) : null,
            )}
            {spot && point ? (
              <View
                pointerEvents="none"
                className="absolute rounded-2xl bg-[#1A1A1A] px-3 py-2"
                style={[
                  styles.bubble,
                  { left: Math.min(width - BUBBLE, Math.max(0, spot.x + (spot.x > width / 2 ? -BUBBLE - 12 : 12))) },
                ]}
              >
                <Text className="text-[15px] font-bold text-white">{formatValue(point.value)}</Text>
                {other ? (
                  <Text className="text-[11px] font-semibold text-white/80">
                    {other.name}: {formatValue(other.values[picked!] ?? 0)}
                  </Text>
                ) : null}
                <Text className="text-[11px] font-medium text-white/60">{point.label}</Text>
              </View>
            ) : null}
          </>
        ) : null}
      </View>
    </GestureDetector>
  );
  if (!other || !name) return chart;
  return (
    <View className="gap-3">
      <View className="flex-row gap-5">
        {[
          { text: name, ink: color },
          { text: other.name, ink: other.color },
        ].map(({ text, ink }) => (
          <View key={text} className="flex-row items-center gap-1.5">
            <View className="h-[3px] w-4 rounded-full" style={{ backgroundColor: ink }} />
            <Text className="text-xs font-semibold text-gray-500">{text}</Text>
          </View>
        ))}
      </View>
      {chart}
    </View>
  );
}

const styles = StyleSheet.create({
  day: { width: 48 },
  bubble: { top: 4, width: BUBBLE, boxShadow: "0 8px 20px rgba(0,0,0,0.18)" },
});
