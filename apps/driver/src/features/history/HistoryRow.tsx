import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { ShimmerBox } from "@repo/app-ui";
import { Ribbon, count, dateOf, timeOf, vnd } from "@repo/app-ui/kit";
import type { OrderResponse } from "@repo/types";
import { MapPin, Pressable, Store, XCircle } from "@repo/ui";
import { netEarningOf } from "@/features/orders/driverOrder";
import { endOf, isDelivered, quantityOf } from "./history";

const MICRO = "text-[9px] font-black uppercase leading-[12px] tracking-widest text-gray-400";

interface HistoryRowProps {
  order: OrderResponse;
  commissionRate: number;
  onPress: (order: OrderResponse) => void;
}

/** A trip that is over: from which store, where to, what, and what the driver got for it. */
export const HistoryRow = React.memo(function HistoryRow({ order, commissionRate, onPress }: HistoryRowProps) {
  const isDone = isDelivered(order);
  const at = endOf(order);
  const quantity = quantityOf(order);
  const amount = isDone ? netEarningOf(order, commissionRate) : order.totalAmount;
  return (
    <Pressable
      onPress={() => onPress(order)}
      accessibilityRole="button"
      accessibilityLabel={`Order ${order.id}, ${order.restaurant?.name}, ${isDone ? `earned ${vnd(amount)}` : "cancelled"}`}
      className="active:scale-[0.98]"
    >
      <View className="rounded-[36px] border border-gray-50 bg-white p-4" style={styles.card}>
        <View className="mb-2 flex-row items-center justify-between gap-3">
          <View className="flex-1 flex-row items-center gap-2.5">
            <View className="h-10 w-10 items-center justify-center rounded-2xl bg-gray-100">
              <Store size={20} color="#6B7280" />
            </View>
            <View className="flex-1">
              <Text className={MICRO}>Store</Text>
              <Text numberOfLines={1} className="text-[15px] font-extrabold leading-5 tracking-tight text-[#1A1A1A]">
                {order.restaurant?.name ?? "Unknown store"}
              </Text>
            </View>
          </View>
          <View className="items-end self-start pt-1">
            <Text className="text-[11px] font-bold text-gray-400">#{order.id}</Text>
            <Text className="text-[10px] font-semibold text-gray-400/80">
              {timeOf(at)} • {dateOf(at).slice(0, 5)}
            </Text>
          </View>
        </View>

        <View className="mb-3 flex-row items-center gap-2 pr-4">
          <View className="h-6 w-6 items-center justify-center rounded-full bg-lime-50">
            <MapPin size={12} color="#84CC16" />
          </View>
          <Text numberOfLines={1} className="flex-1 text-xs font-bold text-gray-500">
            {order.deliveryAddress}
          </Text>
        </View>

        <View className="flex-row items-end justify-between gap-4 border-t border-gray-100 pt-2.5">
          <View className="flex-1">
            <View className="mb-1 flex-row items-center gap-2">
              <Text className={MICRO}>Items</Text>
              <View className="rounded-md bg-gray-400 px-1.5 py-px">
                <Text className="text-[9px] font-black leading-[13px] text-white">{count(quantity, "item")}</Text>
              </View>
            </View>
            <Text numberOfLines={1} className="text-[11px] font-medium italic text-gray-400">
              {(order.orderItems ?? []).map((item) => `${item.quantity}x ${item.dish?.name}`).join(", ")}
            </Text>
          </View>
          <View className="items-end">
            <Text className={MICRO}>{isDone ? "Earned" : "Cancelled"}</Text>
            <Text
              className={`font-anton text-xl font-semibold leading-[27px] tracking-tight ${
                isDone ? "text-primary" : "text-red-400"
              }`}
            >
              {vnd(amount)}
            </Text>
          </View>
        </View>
      </View>
      {isDone ? null : <Ribbon text="Cancelled" icon={XCircle} tone="red" />}
    </Pressable>
  );
});

export function HistoryRowShimmer() {
  return (
    <View className="gap-3 rounded-[36px] border border-gray-50 bg-white p-4" style={styles.card}>
      <View className="flex-row items-center gap-2.5">
        <ShimmerBox className="h-10 w-10 rounded-2xl" />
        <View className="flex-1 gap-1.5">
          <ShimmerBox tone="gray100" className="h-2.5 w-14 rounded-md" />
          <ShimmerBox className="h-4 w-32 rounded-md" />
        </View>
        <ShimmerBox tone="gray100" className="h-4 w-12 rounded-md" />
      </View>
      <View className="flex-row items-center gap-2">
        <ShimmerBox tone="gray100" className="h-6 w-6 rounded-full" />
        <ShimmerBox tone="gray100" className="h-3.5 w-3/5 rounded-md" />
      </View>
      <View className="flex-row items-end justify-between border-t border-gray-100 pt-3">
        <View className="gap-1.5">
          <ShimmerBox tone="gray100" className="h-3 w-20 rounded-md" />
          <ShimmerBox tone="gray100" className="h-3 w-36 rounded-md" />
        </View>
        <ShimmerBox className="h-6 w-24 rounded-lg" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({ card: { boxShadow: "0 4px 25px rgba(0,0,0,0.08)" } });
