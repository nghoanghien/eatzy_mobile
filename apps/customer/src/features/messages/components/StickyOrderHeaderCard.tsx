import React from "react";
import { Text, View } from "react-native";
import { formatVnd } from "@repo/lib";
import { ChevronRight, ImageWithFallback, Pressable } from "@repo/ui";

interface OrderCardData {
  orderId?: string | number;
  restaurantName: string;
  restaurantImage?: string;
  status: string;
  total: number;
  itemCount?: number;
  dishNames?: string;
}

const STATUS: Record<string, { label: string; color: string }> = {
  PENDING: { label: "Pending", color: "text-gray-700" },
  PLACED: { label: "Placed", color: "text-amber-700" },
  PREPARING: { label: "Preparing", color: "text-amber-700" },
  READY: { label: "Ready", color: "text-amber-700" },
  PICKED_UP: { label: "Picked Up", color: "text-amber-700" },
  ARRIVED: { label: "Arrived", color: "text-lime-700" },
  DELIVERED: { label: "Completed", color: "text-lime-700" },
  CANCELLED: { label: "Cancelled", color: "text-red-700" },
};

/** Height the card adds to the chat header, padding included. */
export const ORDER_CARD_SPACE = 110;

/** Order summary pinned to the top of a chat (tap to open that order). */
export function StickyOrderHeaderCard({ order, onPress }: { order: OrderCardData; onPress?: () => void }) {
  const status = STATUS[order.status] || STATUS.PENDING;
  return (
    <View className="px-4 pb-4 pt-1">
      <Pressable
        onPress={onPress}
        className="flex-row h-[90px] overflow-hidden rounded-[30px] bg-white/50 border border-white/40 active:scale-[0.98] active:opacity-90"
        style={{ boxShadow: "0 4px 20px rgba(0,0,0,0.06)" }}
      >
        <View className="w-24 h-full overflow-hidden opacity-90">
          <ImageWithFallback
            src={order.restaurantImage || ""}
            placeholderMode="horizontal"
            className="w-full h-full"
            contentFit="cover"
          />
          <View className="absolute inset-0 bg-black/5" />
        </View>
        <View className="flex-1 min-w-0 p-3 justify-center">
          <View className="flex-row items-start justify-between gap-2 mb-0.5">
            <View className="flex-1 min-w-0">
              <Text numberOfLines={1} className="font-bold text-gray-700 text-[15px] leading-[19px] tracking-tight">
                {order.restaurantName}
              </Text>
              <Text numberOfLines={1} className="text-[10px] leading-[15px] text-gray-400 font-medium italic mt-0.5">
                {order.dishNames}
              </Text>
            </View>
            <View
              className="bg-gray-100/90 px-2 py-1.5 rounded-xl border border-white/10"
              style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
            >
              <Text className={`text-[10px] leading-3 font-bold uppercase tracking-tight ${status.color}`}>
                {status.label}
              </Text>
            </View>
          </View>
          <View className="flex-row items-center justify-between mt-1">
            <Text className="text-[17px] leading-6 font-anton font-semibold text-gray-700 tracking-tight">
              {formatVnd(order.total)}
            </Text>
            <View
              className="w-7 h-7 rounded-full bg-white/50 border border-white/40 items-center justify-center"
              style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
            >
              <ChevronRight size={12} color="#6B7280" strokeWidth={3} />
            </View>
          </View>
        </View>
      </Pressable>
    </View>
  );
}
