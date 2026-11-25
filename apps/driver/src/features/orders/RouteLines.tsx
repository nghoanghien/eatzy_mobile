import React from "react";
import { Text, View } from "react-native";
import type { OrderResponse } from "@repo/types";
import { MapPin } from "@repo/ui";

const Dots = ({ count }: { count: number }) => (
  <View className="items-center gap-[5px] opacity-60">
    {Array.from({ length: count }, (_, i) => (
      <View key={i} className="h-1 w-1 rounded-full bg-slate-300" />
    ))}
  </View>
);

/** From the store to the customer, one below the other with a dotted line in between. */
export function RouteLines({ order, lines = 2 }: { order: OrderResponse; lines?: number }) {
  return (
    <View>
      <View className="flex-row gap-3">
        <View className="items-center">
          <View
            className="h-7 w-7 items-center justify-center rounded-full bg-lime-500"
            style={{ boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)" }}
          >
            <View className="h-3 w-3 rounded-full bg-white" />
          </View>
          <View className="flex-1 overflow-hidden pt-1.5">
            <Dots count={8} />
          </View>
        </View>
        <View className="flex-1 pb-3 pt-0.5">
          <Text className="text-base font-bold leading-[21px] tracking-tight text-[#1A1A1A]">
            {order.restaurant?.name ?? "The store"}
          </Text>
          <Text
            numberOfLines={lines}
            className="mt-0.5 text-sm font-medium leading-[19px] tracking-tight text-gray-400"
          >
            {order.restaurant?.address ?? "No address"}
          </Text>
        </View>
      </View>
      <View className="flex-row gap-3">
        <View className="items-center">
          <View className="pb-1.5">
            <Dots count={1} />
          </View>
          <View
            className="h-7 w-7 items-center justify-center rounded-full bg-red-500"
            style={{ boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)" }}
          >
            <MapPin size={14} color="#FFFFFF" />
          </View>
        </View>
        <View className="flex-1 pt-2.5">
          <Text className="text-base font-bold leading-[21px] tracking-tight text-[#1A1A1A]">Drop-off</Text>
          <Text
            numberOfLines={lines}
            className="mt-0.5 text-sm font-medium leading-[19px] tracking-tight text-gray-400"
          >
            {order.deliveryAddress}
          </Text>
        </View>
      </View>
    </View>
  );
}
