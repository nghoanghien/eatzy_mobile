import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { webTiming } from "@repo/app-ui";
import { CircleCheck, MotiView } from "@repo/ui";
import { shortVnd, thousands } from "@/shared/format";
import { Card } from "@/components/Details";

const TARGET = 95;

interface CompletionCardProps {
  completedOrders: number;
  totalOrders: number;
  averageOrderValue: number;
}

/** How many of the orders were delivered, against what is aimed for. */
export function CompletionCard({ completedOrders, totalOrders, averageOrderValue }: CompletionCardProps) {
  const percent = totalOrders > 0 ? Math.min(100, Math.max(0, (completedOrders / totalOrders) * 100)) : 0;
  return (
    <View className="px-4">
      <Card title="Tỉ lệ hoàn thành" icon={CircleCheck}>
        <View className="flex-row items-end justify-between">
          <Text className="font-anton text-[34px] font-bold leading-[46px] text-[#1A1A1A]">
            {percent.toFixed(1).replace(".", ",")}%
          </Text>
          <Text className="pb-2 text-[13px] font-bold text-gray-900">{shortVnd(averageOrderValue)} / đơn</Text>
        </View>
        <View className="mt-3 h-3 rounded-full bg-gray-100">
          <MotiView
            from={{ width: "0%" }}
            animate={{ width: `${percent}%` }}
            transition={webTiming(1000, 300)}
            style={styles.bar}
          />
          <View style={[styles.target, { left: `${TARGET}%` }]} />
        </View>
        <View className="mt-3 flex-row justify-between">
          <Text className="text-xs font-medium text-gray-500">
            {thousands(completedOrders)} thành công / {thousands(totalOrders)} đơn
          </Text>
          <Text className="text-xs font-bold text-gray-500">Mục tiêu {TARGET}%</Text>
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { height: "100%", borderRadius: 999, backgroundColor: "#84CC16" },
  target: { position: "absolute", top: -4, bottom: -4, width: 2, borderRadius: 1, backgroundColor: "#1A1A1A" },
});
