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

/** One of the orders in the header of the drawer on a tablet; the one that is on is shown below. */
function OrderTab({ order, isOn, onPress }: OrderTabProps) {
  const { color, icon: Icon, iconColor } = getOrderStatusStyle(order.orderStatus);
  return (
    <Pressable
      onPress={() => onPress(order.id)}
      sound="tap"
      accessibilityRole="tab"
      accessibilityState={{ selected: isOn }}
      className={`h-[64px] max-w-[240px] flex-row items-center gap-3 rounded-[24px] border-[1.5px] py-2 pl-2.5 pr-4 active:scale-[0.98] ${
        isOn ? "border-lime-500 bg-white" : "border-gray-100 bg-gray-50"
      }`}
      style={isOn ? { boxShadow: "0 4px 12px rgba(132,204,22,0.14)" } : undefined}
    >
      <View
        className={`h-11 min-w-[44px] items-center justify-center rounded-2xl px-1.5 ${isOn ? "bg-lime-100" : "bg-gray-100"}`}
      >
        <Text className={`font-anton text-sm ${isOn ? "text-lime-700" : "text-gray-500"}`}>#{order.id}</Text>
      </View>
      <View className="flex-shrink">
        <Text numberOfLines={1} className={`text-sm font-bold ${isOn ? "text-[#1A1A1A]" : "text-gray-600"}`}>
          {order.restaurant?.name}
        </Text>
        <View className="mt-0.5 flex-row items-center gap-1.5">
          <Icon size={12} color={iconColor} strokeWidth={2.6} />
          <Text numberOfLines={1} className={`shrink text-[11px] font-bold ${color}`}>
            {statusLabel(order.orderStatus)}
          </Text>
          <Text className="text-[11px] font-medium text-gray-400">{formatVnd(order.totalAmount ?? 0)}</Text>
        </View>
      </View>
    </Pressable>
  );
}

export default React.memo(OrderTab);
