import React from "react";
import { Text, View } from "react-native";
import type { OrderResponse } from "@repo/types";
import { formatVnd } from "@repo/lib";
import { ChevronRight, Clock, ImageWithFallback, MessageCircle, Store, Pressable } from "@repo/ui";
import { useOrderChatCount } from "@repo/app-ui/chat";
import { openOrderChat } from "@/features/messages/Messages";
import { stageOf } from "@/features/bank-transfer/awaitsTransfer";
import { getOrderStatusStyle, getStatusDescription } from "../constants";
import { LoopView } from "@repo/app-ui";

const SMALL_SHADOW = "0 1px 2px rgba(0,0,0,0.05)";
const TERMINAL = ["DELIVERED", "CANCELLED", "REJECTED"];

function AnimatedDots() {
  return (
    <View className="flex-row ml-0.5">
      {[0, 1, 2].map((i) => (
        <LoopView key={i} from={{ opacity: 0 }} to={{ opacity: 1 }} duration={700} delay={i * 200} reverse>
          <Text className="text-[14px] font-black text-gray-500 leading-[12px]">.</Text>
        </LoopView>
      ))}
    </View>
  );
}

/** Order summary card with a coloured status "shell" peeking out underneath. */
function CurrentOrderCard({ order, onPress }: { order: OrderResponse; onPress: (orderId: number) => void }) {
  const stage = stageOf(order);
  const config = getOrderStatusStyle(stage);
  const StatusIcon = config.icon;
  const msgCount = useOrderChatCount(order.id);

  const totalItems = order.orderItems.reduce((acc, item) => acc + item.quantity, 0);
  const dishNames = order.orderItems.map((item) => item.dish.name).join(", ");
  const orderDate = order.createdAt ? new Date(order.createdAt) : new Date();
  const timeStr = orderDate.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const isActive = !TERMINAL.includes(order.orderStatus?.toUpperCase().trim());

  return (
    <View className="relative w-full mb-4">
      {/* The dots below move all the time: what stands still is drawn once, and not again for each step of theirs */}
      <View renderToHardwareTextureAndroid pointerEvents="none" className="absolute -inset-1">
        <View
          className={`absolute inset-1 ${config.bg} rounded-[40px] rounded-b-[32px]`}
          style={{ boxShadow: SMALL_SHADOW }}
        />
      </View>

      <Pressable
        onPress={() => onPress(order.id)}
        className="z-10 w-full rounded-[40px] bg-white active:scale-[0.98]"
        style={{ height: 140, boxShadow: "0 5px 25px rgba(0,0,0,0.08)" }}
      >
        <View renderToHardwareTextureAndroid className="h-full w-full flex-row overflow-hidden rounded-[40px]">
          <View className="relative w-36 h-full overflow-hidden">
            <ImageWithFallback
              src={order.restaurant.imageUrl || ""}
              placeholderMode="horizontal"
              className="w-full h-full"
              contentFit="cover"
            />
            <View className="absolute inset-0 bg-black/15" />
            <View
              className="absolute top-4 left-4 bg-white/95 px-2.5 py-1 rounded-3xl border border-lime-500/10"
              style={{ boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -4px rgba(0,0,0,0.1)" }}
            >
              <Text className="text-[10px] font-black font-anton uppercase tracking-wide text-lime-600">
                {totalItems} {totalItems === 1 ? "ITEM" : "ITEMS"}
              </Text>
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
                <Text className="text-[8px] font-black uppercase tracking-widest leading-[10px] text-gray-400">
                  Store
                </Text>
              </View>
              <Text numberOfLines={1} className="font-bold text-gray-700 text-base leading-5 tracking-tight">
                {order.restaurant.name}
              </Text>
              <Text numberOfLines={1} className="text-[10px] text-gray-500 font-medium italic opacity-60">
                {dishNames}
              </Text>
            </View>
            <View className="border-t border-gray-50 pt-2.5">
              <Text className="text-[8px] font-black text-gray-400 uppercase tracking-[1.2px] leading-[10px] mb-1 opacity-50">
                Total
              </Text>
              <Text className="text-xl leading-6 tracking-tight font-anton font-semibold text-gray-700">
                {formatVnd(order.totalAmount)}
              </Text>
            </View>
            <View className="absolute bottom-3 right-3 w-9 h-9 rounded-full items-center justify-center bg-gray-50">
              <ChevronRight size={16} color="#1A1A1A" strokeWidth={3} />
            </View>
          </View>
        </View>
      </Pressable>

      {/* Status panel */}
      <View className="z-10 px-4 py-2 flex-row items-center justify-between">
        <View className="flex-row items-center gap-2 flex-1 min-w-0">
          <View
            className={`w-8 h-8 rounded-full ${config.iconBg} items-center justify-center`}
            style={{ boxShadow: SMALL_SHADOW }}
          >
            <StatusIcon size={14} color={config.iconColor} strokeWidth={3} />
          </View>
          <View className="flex-row items-center flex-1 min-w-0">
            <Text className={`text-[12px] font-extrabold uppercase ${config.color}`}>{config.label}</Text>
            <View className="w-1 h-1 rounded-full bg-gray-300 mx-1.5" />
            <Text
              numberOfLines={1}
              className="flex-shrink text-[11px] font-bold tracking-tight text-gray-500 italic opacity-80"
            >
              {getStatusDescription(stage)}
            </Text>
            {isActive && <AnimatedDots />}
          </View>
        </View>

        {order.driver ? (
          <Pressable
            onPress={() => openOrderChat(order.id)}
            className="relative w-7 h-7 rounded-full bg-white items-center justify-center border border-gray-100 active:scale-90"
            style={{ boxShadow: SMALL_SHADOW }}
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

export default React.memo(CurrentOrderCard);
