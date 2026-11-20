import React, { useState } from "react";
import { Text, View } from "react-native";
import { ChartArea, Pressable, Table2 } from "@repo/ui";
import { AreaChart, type ChartPoint } from "@/components/AreaChart";
import { Card } from "@/components/Details";

interface ChartCardProps {
  id: string;
  title: string;
  note: string;
  total: string;
  color: string;
  points: ChartPoint[];
  formatAxis: (value: number) => string;
  formatValue: (value: number) => string;
}

/** A chart with its total. The button turns it into the plain numbers. */
export function ChartCard({ id, title, note, total, color, points, formatAxis, formatValue }: ChartCardProps) {
  const [isTable, setIsTable] = useState(false);
  const Icon = isTable ? ChartArea : Table2;
  return (
    <View className="px-4">
      <Card>
        <View className="mb-4 flex-row items-start justify-between gap-3">
          <View className="flex-1">
            <View className="flex-row items-center gap-2">
              <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
              <Text className="text-base font-bold tracking-tight text-gray-600">{title}</Text>
            </View>
            <Text className="mt-1 font-anton text-[28px] font-bold leading-[40px] text-[#1A1A1A]">{total}</Text>
            <Text className="text-xs font-medium text-gray-400">{note}</Text>
          </View>
          <Pressable
            onPress={() => setIsTable(!isTable)}
            accessibilityRole="button"
            accessibilityLabel={isTable ? "Show as chart" : "Show as table"}
            className="h-10 w-10 items-center justify-center rounded-full bg-gray-50 active:scale-90"
          >
            <Icon size={18} color="#4B5563" />
          </Pressable>
        </View>
        {isTable ? (
          <View>
            {points.map(({ label, value }, i) => (
              <View
                key={label}
                className={`flex-row justify-between px-3 py-2.5 ${i % 2 ? "" : "rounded-xl bg-gray-50"}`}
              >
                <Text className="text-[13px] font-medium text-gray-500">{label}</Text>
                <Text className="text-[13px] font-bold text-gray-900">{formatValue(value)}</Text>
              </View>
            ))}
          </View>
        ) : (
          <AreaChart id={id} points={points} color={color} formatAxis={formatAxis} formatValue={formatValue} />
        )}
      </Card>
    </View>
  );
}
