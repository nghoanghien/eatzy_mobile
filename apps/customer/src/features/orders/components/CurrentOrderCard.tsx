import React from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import type { OrderResponse } from "@repo/types";
import { formatVnd } from "@repo/lib";
import { ChevronRight, Clock, ImageWithFallback, MessageCircle, MotiView, Store } from "@repo/ui";
import { useOrderChatCount } from "@/features/messages/hooks/useOrderChatCount";
import { getOrderStatusStyle, getStatusDescription } from "../constants";
import { Scrim } from "@/components/ui/Scrim";

const TERMINAL = ["DELIVERED", "CANCELLED", "REJECTED"];

function AnimatedDots() {
  return (
    <View className="flex-row ml-0.5">
      {[0, 1, 2].map((i) => (
        <MotiView
          key={i}
          from={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ type: "timing", duration: 700, delay: i * 200, loop: true, repeatReverse: true }}
        >
          <Text className="text-[14px] font-black text-gray-500 leading-[12px]">.</Text>
        </MotiView>
      ))}
    </View>
  );
}

/** Order summary card with a coloured status "shell" peeking out underneath. */
export default function CurrentOrderCard({ order, onPress }: { order: OrderResponse; onPress: () => void }) {
  const router = useRouter();
  const config = getOrderStatusStyle(order.orderStatus);
  const StatusIcon = config.icon;
  const { msgCount } = useOrderChatCount(order.id, !!order.driver);

  const totalItems = order.orderItems.reduce((acc, item) => acc + item.quantity, 0);
  const dishNames = order.orderItems.map((item) => item.dish.name).join(", ");
  const orderDate = order.createdAt ? new Date(order.createdAt) : new Date();
  const timeStr = orderDate.toLocaleDateString("vi-VN", { day: "numeric", month: "short" });
  const isActive = !TERMINAL.includes(order.orderStatus?.toUpperCase().trim());

  return (
    <View className="relative w-full mb-4">
      <View className={`absolute inset-0 ${config.bg} rounded-[40px] rounded-b-[32px]`} />

      <Pressable
        onPress={onPress}
        className="z-10 w-full flex-row overflow-hidden rounded-[40px] bg-white active:scale-[0.98]"
        style={{ height: 140, boxShadow: "0 5px 25px rgba(0,0,0,0.08)" }}
      >
        <View className="relative w-36 h-full overflow-hidden">
          <ImageWithFallback src={order.restaurant.imageUrl || ""} placeholderMode="horizontal" className="w-full h-full" contentFit="cover" />
          <Scrim to="t" from="rgba(0,0,0,0.3)" end="rgba(0,0,0,0.05)" />
          <View className="absolute top-4 left-4 bg-white/95 px-2.5 py-1 rounded-3xl border border-lime-500/10">
            <Text className="text-[10px] font-black font-anton uppercase text-lime-600">{totalItems} MÓN</Text>
          </View>
          <View className="absolute bottom-3 right-3 flex-row items-center gap-1 bg-black/30 px-2 py-1 rounded-xl border border-white/5">
            <Clock size={12} color="rgba(255,255,255,0.8)" strokeWidth={2.2} />
            <Text className="text-white/80 text-[10px] font-semibold">{timeStr}</Text>
          </View>
        </View>

        <View className="flex-1 p-4 justify-between min-w-0">
          <View className="gap-0.5">
            <View className="flex-row items-center gap-1.5 mb-1">
              <Store size={12} color="#78C841" />
              <Text className="text-[8px] font-black uppercase tracking-widest text-gray-400">Cửa hàng</Text>
            </View>
            <Text numberOfLines={1} className="font-bold text-gray-700 text-base tracking-tight">{order.restaurant.name}</Text>
            <Text numberOfLines={1} className="text-[10px] text-gray-500 font-medium italic opacity-60">{dishNames}</Text>
          </View>
          <View className="border-t border-gray-50 pt-2.5">
            <Text className="text-[8px] font-black text-gray-400 uppercase tracking-[2px] mb-1 opacity-50">Tổng thanh toán</Text>
            <Text className="text-xl font-anton font-semibold text-gray-700">{formatVnd(order.totalAmount)}</Text>
          </View>
          <View className="absolute bottom-3 right-3 w-9 h-9 rounded-full items-center justify-center bg-gray-50">
            <ChevronRight size={16} color="#6B7280" strokeWidth={3} />
          </View>
        </View>
      </Pressable>

      {/* Status panel */}
      <View className="z-10 px-4 py-2 flex-row items-center justify-between">
        <View className="flex-row items-center gap-2 flex-1 min-w-0">
          <View className={`w-8 h-8 rounded-full ${config.iconBg} items-center justify-center`}>
            <StatusIcon size={14} color={config.iconColor} strokeWidth={3} />
          </View>
          <View className="flex-row items-center flex-1 min-w-0">
            <Text className={`text-[12px] font-extrabold uppercase ${config.color}`}>{config.label}</Text>
            <View className="w-1 h-1 rounded-full bg-gray-300 mx-1.5" />
            <Text numberOfLines={1} className="flex-shrink text-[11px] font-bold text-gray-500 italic opacity-80">
              {getStatusDescription(order.orderStatus)}
            </Text>
            {isActive && <AnimatedDots />}
          </View>
        </View>

        {order.driver ? (
          <Pressable
            onPress={() => router.push({ pathname: "/messages", params: { orderId: String(order.id), from: "card" } })}
            className="relative w-7 h-7 rounded-full bg-white items-center justify-center border border-gray-100 active:scale-90"
          >
            <MessageCircle size={14} color="#6B7280" strokeWidth={3} />
            {msgCount > 0 && (
              <View className="absolute -top-1.5 -right-1.5 min-w-[14px] h-[14px] rounded-full bg-red-500 items-center justify-center px-0.5 border border-white">
                <Text className="text-white text-[8px] font-black">{msgCount}</Text>
              </View>
            )}
          </Pressable>
        ) : (
          <View className="w-7 h-7 rounded-full bg-white items-center justify-center border border-gray-100">
            <ChevronRight size={14} color="#D1D5DB" strokeWidth={3} />
          </View>
        )}
      </View>
    </View>
  );
}
