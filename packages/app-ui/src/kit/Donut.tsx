import React from "react";
import { Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

export interface Slice {
  label: string;
  value: number;
  color: string;
  /** At the end of its line, instead of the value. */
  text?: string;
}

const SIZE = 168;
const STROKE = 24;
const RADIUS = (SIZE - STROKE) / 2;
const AROUND = 2 * Math.PI * RADIUS;
const GAP = 3;

/** Parts of a whole, each with its name, its share and its value next to it. */
export function Donut({ slices, center, caption }: { slices: Slice[]; center: string; caption: string }) {
  const total = slices.reduce((sum, { value }) => sum + value, 0);
  const shown = slices.filter(({ value }) => value > 0);
  let before = 0;
  return (
    <View className="gap-5">
      <View className="items-center justify-center" style={{ height: SIZE }}>
        <Svg width={SIZE} height={SIZE}>
          {total === 0 ? (
            <Circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} stroke="#F3F4F6" strokeWidth={STROKE} fill="none" />
          ) : null}
          {shown.map(({ label, value, color }) => {
            const length = (value / total) * AROUND;
            const start = before;
            before += length;
            return (
              <Circle
                key={label}
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={RADIUS}
                stroke={color}
                strokeWidth={STROKE}
                fill="none"
                strokeDasharray={[Math.max(1, length - (shown.length > 1 ? GAP : 0)), AROUND]}
                strokeDashoffset={-start}
                transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
              />
            );
          })}
        </Svg>
        <View className="absolute items-center">
          <Text className="font-anton text-2xl font-bold leading-[34px] text-[#1A1A1A]">{center}</Text>
          <Text className="text-[11px] font-semibold text-gray-400">{caption}</Text>
        </View>
      </View>
      <View className="gap-3">
        {slices.map(({ label, value, color, text }) => (
          <View key={label} className="flex-row items-center gap-3">
            <View className="h-3 w-3 rounded-full" style={{ backgroundColor: color }} />
            <Text numberOfLines={1} className="flex-1 text-sm font-semibold text-[#1A1A1A]">
              {label}
            </Text>
            <Text className="text-xs font-semibold text-gray-400">
              {total > 0 ? `${Math.round((value / total) * 100)}%` : "0%"}
            </Text>
            <Text className="min-w-[52px] text-right text-sm font-bold text-[#1A1A1A]">{text ?? value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
