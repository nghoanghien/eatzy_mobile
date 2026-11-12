import React, { memo } from "react";
import { ScrollView, Text, View } from "react-native";
import { RecentOrderCardShimmer } from "@/components/shimmer";
import type { OrderResponse } from "@repo/types";
import { formatVnd } from "@repo/lib";
import { AlertCircle, ImageWithFallback, MessageSquareText, ShoppingBag, User, Pressable } from "@repo/ui";
import { EmptyState } from "@/components/ui/EmptyState";
import { useCurrentOrders } from "@/features/orders/hooks/useCurrentOrders";
import { useOrderChatCount } from "../hooks/useOrderChatCount";
import { Scrim } from "@/components/ui/Scrim";

function RecentOrderCard({ order, onPress }: { order: OrderResponse; onPress: () => void }) {
  const driverName = order.driver?.name || "Finding driver...";
  const dishNames = order.orderItems?.map((i) => i.dish?.name).join(", ") || "Order items...";
  const { msgCount } = useOrderChatCount(order.id, !!order.driver);

  return (
    <Pressable onPress={onPress} className="relative w-[130px] active:scale-95">
      <View
        className="absolute inset-0 bg-[#F9FAFB] rounded-[32px] rounded-b-[24px]"
        style={{ boxShadow: "0 0 12px rgba(0,0,0,0.12)" }}
      />
      <View
        className="w-full bg-white rounded-[32px] overflow-hidden"
        style={{ aspectRatio: 4 / 5, boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)" }}
      >
        <ImageWithFallback
          src={order.restaurant?.imageUrl || ""}
          placeholderMode="vertical"
          containerClassName="absolute inset-0"
          className="w-full h-full"
          contentFit="cover"
        />
        <Scrim to="t" from="rgba(0,0,0,0.95)" via="rgba(0,0,0,0.4)" end="rgba(0,0,0,0)" />
        <Scrim to="b" from="rgba(0,0,0,0.2)" end="rgba(0,0,0,0)" />

        <View className="absolute top-3 right-3 w-7 h-7 rounded-xl bg-white/20 border border-white/30 items-center justify-center">
          <MessageSquareText size={16} color="#fff" />
          {msgCount > 0 && (
            <View className="absolute -top-1.5 -right-1.5 min-w-[15px] h-[15px] rounded-full bg-primary items-center justify-center px-0.5 border border-white">
              <Text className="text-black text-[9px] font-black">{msgCount}</Text>
            </View>
          )}
        </View>

        <View className="absolute bottom-3 left-3 right-3 gap-1">
          <Text numberOfLines={2} className="text-[14px] font-semibold text-white leading-[17px] tracking-tight">
            {order.restaurant?.name}
          </Text>
          <Text numberOfLines={1} className="text-[10px] text-white/70 font-medium italic">
            {dishNames}
          </Text>
          <Text className="text-[15px] font-anton text-white pl-1 pt-1.5 pb-1">{formatVnd(order.totalAmount)}</Text>
        </View>
      </View>

      <View className="pt-2 pb-1.5 px-3 flex-row items-center gap-1.5">
        <View className="w-4 h-4 rounded-full bg-slate-100 items-center justify-center">
          <User size={10} color="#9CA3AF" />
        </View>
        <Text numberOfLines={1} className="flex-1 text-[9px] font-bold text-gray-500 uppercase tracking-tighter">
          {driverName}
        </Text>
      </View>
    </Pressable>
  );
}

/** Horizontal strip of active orders; tapping one with a driver opens its chat. */
const RecentOrdersList = memo(function RecentOrdersList({ onSelectChat }: { onSelectChat?: (chatId: string) => void }) {
  const { orders, isLoading, isError } = useCurrentOrders();

  if (isError) {
    return (
      <View className="px-6 py-6">
        <EmptyState
          icon={AlertCircle}
          title="Something went wrong"
          description="We couldn't load your recent orders. Please try again."
        />
      </View>
    );
  }

  if (!isLoading && orders.length === 0) {
    return (
      <View className="px-6 py-6">
        <EmptyState
          icon={ShoppingBag}
          title="No Active Orders"
          description="You don't have any active orders right now. Ready to satisfy your cravings?"
        />
      </View>
    );
  }

  return (
    <View className="gap-3 py-1.5 pl-4">
      <View className="flex-row items-center justify-between pr-4">
        <Text className="text-base font-bold text-[#1A1A1A] tracking-tight pl-1">Recent Orders</Text>
        {orders.length > 0 && (
          <View className="px-2 py-0.5 bg-lime-100 rounded-full">
            <Text className="text-[9px] font-bold text-lime-600 uppercase tracking-tighter">
              {orders.length} Active
            </Text>
          </View>
        )}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="-ml-4 -mt-4"
        contentContainerStyle={{ gap: 12, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24 }}
      >
        {isLoading ? (
          <RecentOrderCardShimmer />
        ) : (
          orders.map((order) => (
            <RecentOrderCard
              key={order.id}
              order={order}
              onPress={() => {
                if (onSelectChat && order.driver) onSelectChat(`order_${order.id}`);
              }}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
});

export default RecentOrdersList;
