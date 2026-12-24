import React, { memo } from "react";
import { Text, View } from "react-native";
import type { OrderResponse } from "@repo/types";
import { formatVnd } from "@repo/lib";
import { Clock, ImageWithFallback, MapPin, Pressable } from "@repo/ui";
import { getOrderStatusStyle } from "../constants";

interface OrderHistoryCardProps {
  order: OrderResponse;
  onPress: (order: OrderResponse) => void;
}

/** Horizontal history row: photo with status chip + date, total, restaurant, dishes and address. */
const OrderHistoryCard = memo(function OrderHistoryCard({ order, onPress }: OrderHistoryCardProps) {
  const config = getOrderStatusStyle(order.orderStatus);
  const StatusIcon = config.icon;
  const totalItems = order.orderItems.reduce((acc, item) => acc + item.quantity, 0);
  const dishNames = order.orderItems.map((item) => item.dish.name).join(", ");
  const orderDate = order.createdAt ? new Date(order.createdAt) : new Date();
  const timeStr = orderDate.toLocaleDateString("vi-VN", { day: "numeric", month: "short" });

  return (
    <Pressable
      onPress={() => onPress(order)}
      className="w-full rounded-[34px] bg-white active:scale-[0.98]"
      style={{ height: 160, boxShadow: "0 5px 25px rgba(0,0,0,0.08)" }}
    >
      {/* One picture while the list scrolls, instead of the photo, its round corners and all the texts each time */}
      <View renderToHardwareTextureAndroid className="relative h-full w-full flex-row overflow-hidden rounded-[34px]">
        <View className="relative w-40 h-full overflow-hidden">
          <ImageWithFallback
            src={order.restaurant.imageUrl || ""}
            placeholderMode="horizontal"
            className="w-full h-full"
            contentFit="cover"
          />
          <View className="absolute inset-0 bg-black/15" />

          <View
            className={`absolute top-3 left-3 flex-row items-center gap-1.5 bg-white/95 pl-1 pr-2.5 py-1 rounded-full border ${config.border}`}
            style={{ boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -4px rgba(0,0,0,0.1)" }}
          >
            <View className={`w-5 h-5 rounded-full ${config.iconBg} items-center justify-center`}>
              <StatusIcon size={10} color={config.iconColor} strokeWidth={3} />
            </View>
            <Text className={`text-[10px] font-black font-anton uppercase ${config.color}`}>{config.label}</Text>
          </View>

          <View className="absolute bottom-3 right-3 flex-row items-center gap-1 bg-black/30 px-2 py-1 rounded-xl border border-white/5">
            <Clock size={12} color="rgba(255,255,255,0.8)" strokeWidth={2.2} />
            <Text className="text-white/80 text-[10px] font-semibold">{timeStr}</Text>
          </View>
        </View>

        <View className="flex-1 p-4 min-w-0">
          <View className="absolute top-3 right-3 bg-gray-100 px-2 py-1 rounded-xl z-30">
            <Text className="text-[10px] font-bold text-gray-400">{totalItems} items</Text>
          </View>

          <Text className="text-gray-400 text-[9px] leading-[9px] uppercase font-bold tracking-widest">
            Total Amount
          </Text>
          <Text className="mt-1 text-xl leading-[25px] font-anton font-semibold text-[#1A1A1A]">
            {formatVnd(order.totalAmount)}
          </Text>
          <Text numberOfLines={1} className="mt-4 text-[14px] leading-[18px] font-bold text-gray-800 tracking-tight">
            {order.restaurant.name}
          </Text>
          <Text
            numberOfLines={2}
            className="mt-0.5 text-[11px] leading-[16px] text-gray-500 font-medium italic tracking-tight"
          >
            {dishNames}
          </Text>
          <View className="mt-4 flex-row items-start gap-1">
            <MapPin size={10} color="#9CA3AF" style={{ marginTop: 2 }} />
            <Text numberOfLines={1} className="flex-1 text-[9px] leading-[14px] text-gray-400 font-medium">
              {order.deliveryAddress}
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
});

export default OrderHistoryCard;
