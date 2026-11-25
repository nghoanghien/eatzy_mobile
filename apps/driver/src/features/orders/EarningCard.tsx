import React from "react";
import { Text, View } from "react-native";
import { thousands, vnd } from "@repo/app-ui/kit";
import type { OrderResponse } from "@repo/types";
import { netEarningOf, paymentOf } from "./driverOrder";
import { useCommissionRate } from "./useCommissionRate";

const TINY = "text-[10px] font-bold uppercase tracking-widest text-gray-400";

const Line = ({ label, value }: { label: string; value: string }) => (
  <View className="flex-row items-center justify-between">
    <Text className="text-[15px] font-medium tracking-tight text-gray-400">{label}</Text>
    <Text className="text-[15px] font-bold tracking-tight text-[#1A1A1A]">{value}</Text>
  </View>
);

interface EarningCardProps {
  order: OrderResponse;
  /** What the sum at the bottom is called. */
  label: string;
  showsType?: boolean;
}

/** What the order is worth, and to the driver. */
export function EarningCard({ order, label, showsType }: EarningCardProps) {
  const rate = useCommissionRate();
  return (
    <View className="gap-1.5 rounded-[32px] bg-gray-200/60 p-5">
      {showsType ? <Line label="Order type:" value="Food delivery" /> : null}
      <Line label="Order value:" value={vnd(order.subtotal)} />
      <Line label="Payment:" value={paymentOf(order.paymentMethod)} />
      <View className="my-1 h-px bg-gray-300/50" />
      <View className="flex-row items-end justify-between pt-1">
        <View>
          <Text className={`mb-1 ${TINY}`}>{label}</Text>
          <Text className="text-2xl font-black tracking-tighter text-[#1A1A1A]">
            {thousands(netEarningOf(order, rate))}
            <Text className="text-sm font-bold text-lime-500"> đ</Text>
          </Text>
        </View>
        <View className="items-end">
          <Text className={`mb-1 ${TINY}`}>Distance</Text>
          <Text className="text-sm font-extrabold text-[#555555]">
            {order.distance ? `${order.distance.toFixed(1)} km` : "--"}
          </Text>
        </View>
      </View>
    </View>
  );
}
