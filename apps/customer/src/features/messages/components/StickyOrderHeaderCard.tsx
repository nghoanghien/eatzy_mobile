import React from "react";
import { Pressable, Text, View } from "react-native";
import { formatVnd } from "@repo/lib";
import { ChevronRight, ImageWithFallback } from "@repo/ui";

interface OrderCardData {
  orderId?: string | number;
  restaurantName: string;
  restaurantImage?: string;
  status: string;
  total: number;
  itemCount?: number;
  dishNames?: string;
}

const STATUS: Record<string, { label: string; color: string; bg: string }> = {
  PENDING: { label: "Pending", color: "text-gray-700", bg: "bg-gray-200/60" },
  PLACED: { label: "Placed", color: "text-amber-700", bg: "bg-amber-200/60" },
  PREPARING: { label: "Preparing", color: "text-amber-700", bg: "bg-amber-200/60" },
  READY: { label: "Ready", color: "text-amber-700", bg: "bg-amber-200/60" },
  PICKED_UP: { label: "Picked Up", color: "text-amber-700", bg: "bg-amber-200/60" },
  ARRIVED: { label: "Arrived", color: "text-lime-700", bg: "bg-lime-200/60" },
  DELIVERED: { label: "Completed", color: "text-lime-700", bg: "bg-lime-200/60" },
  CANCELLED: { label: "Cancelled", color: "text-red-700", bg: "bg-red-100" },
};

/** Compact order summary pinned to the top of a chat (tap to open that order). */
export function StickyOrderHeaderCard({ order, onPress }: { order: OrderCardData; onPress?: () => void }) {
  const config = STATUS[order.status] || STATUS.PENDING;
  return (
    <Pressable
      onPress={onPress}
      className="flex-row overflow-hidden rounded-[20px] bg-white/70 border border-white/40 active:opacity-90"
      style={{ height: 56, shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 12, elevation: 2 }}
    >
      <View className="w-14 h-full overflow-hidden">
        <ImageWithFallback src={order.restaurantImage || ""} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
      </View>
      <View className="flex-1 px-3 flex-row items-center justify-between min-w-0">
        <View className="flex-1 min-w-0 mr-2">
          <Text numberOfLines={1} className="font-bold text-gray-700 text-[13px] tracking-tight">{order.restaurantName}</Text>
          <Text className="text-[13px] font-anton font-bold text-gray-500 mt-1">{formatVnd(order.total)}</Text>
        </View>
        <View className="flex-row items-center gap-1.5">
          <View className={`px-2.5 py-1 rounded-full ${config.bg}`}>
            <Text className={`text-[10px] font-black font-anton uppercase ${config.color}`}>{config.label}</Text>
          </View>
          <ChevronRight size={16} color="#9CA3AF" strokeWidth={3} />
        </View>
      </View>
    </Pressable>
  );
}
