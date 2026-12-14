import React from "react";
import { Text, View } from "react-native";
import { formatVnd } from "@repo/lib";
import type { OrderResponse } from "@repo/types";
import { Pressable } from "@repo/ui";
import { getOrderStatusStyle, statusLabel } from "../constants";

interface OrderTabProps {
  order: OrderResponse;
  isOn: boolean;
  onPress: (orderId: number) => void;
}

/** One of the orders at the left of the drawer of a tablet; the one that is on is shown next to them. */
function OrderTab({ order, isOn, onPress }: OrderTabProps) {
  const { bg, color, icon: Icon, iconColor } = getOrderStatusStyle(order.orderStatus);
  return (
    <Pressable
      onPress={() => onPress(order.id)}
      sound="tap"
      accessibilityRole="tab"
      accessibilityState={{ selected: isOn }}
      className={`gap-3 rounded-[28px] border-2 bg-white p-4 active:scale-[0.98] ${isOn ? "border-lime-500" : "border-white"}`}
      style={{ boxShadow: isOn ? "0 8px 24px rgba(120,200,65,0.18)" : "0 2px 10px rgba(0,0,0,0.04)" }}
    >
      <View className="flex-row items-center justify-between gap-2">
        <View className={`rounded-xl px-2.5 py-1 ${isOn ? "bg-lime-500" : "bg-gray-100"}`}>
          <Text className={`text-xs font-bold ${isOn ? "text-white" : "text-gray-600"}`}>#{order.id}</Text>
        </View>
        <Text className="font-anton text-base text-[#1A1A1A]">{formatVnd(order.totalAmount ?? 0)}</Text>
      </View>
      <Text numberOfLines={2} className="text-[15px] font-bold leading-[20px] text-[#1A1A1A]">
        {order.restaurant?.name}
      </Text>
      <View className={`flex-row items-center gap-1.5 self-start rounded-full px-3 py-1.5 ${bg}`}>
        <Icon size={13} color={iconColor} strokeWidth={2.6} />
        <Text numberOfLines={1} className={`shrink text-[11px] font-bold ${color}`}>
          {statusLabel(order.orderStatus)}
        </Text>
      </View>
    </Pressable>
  );
}

export default React.memo(OrderTab);
