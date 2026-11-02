import React, { useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatVnd } from "@repo/lib";
import type { DriverHistoryOrder } from "@repo/types";
import {
  ChevronLeft,
  MapPin,
  Package,
  Ticket,
  X,
  haptic,
} from "@repo/ui";
import DriverOrderDetailDrawerShimmer from "./DriverOrderDetailDrawerShimmer";

interface LinkedOrderViewProps {
  order: DriverHistoryOrder | null;
  isLoading: boolean;
  onRefresh: () => Promise<void>;
  onBack: () => void;
  onClose: () => void;
}

export default function LinkedOrderView({
  order,
  isLoading,
  onRefresh,
  onBack,
  onClose,
}: LinkedOrderViewProps) {
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  if (isLoading || !order) {
    return (
      <View className="flex-1 bg-white">
        <View className="flex-row items-center justify-between px-5 py-5 border-b border-gray-100">
          <Pressable
            onPress={() => {
              haptic.selection();
              onBack();
            }}
            className="flex-row items-center gap-1.5 active:opacity-70"
          >
            <ChevronLeft size={20} color="#6B7280" />
            <Text className="font-anton uppercase text-sm text-gray-500">Back</Text>
          </Pressable>
          <Pressable
            onPress={onClose}
            className="p-2.5 bg-gray-100 rounded-full active:scale-90"
          >
            <X size={20} color="#374151" />
          </Pressable>
        </View>
        <DriverOrderDetailDrawerShimmer />
      </View>
    );
  }

  const grossEarnings = order.earnings + (order.platformFee || 0);
  const commissionPct = Math.round(
    ((order.platformFee || 0) / (grossEarnings || 1)) * 100
  );

  return (
    <View className="flex-1 bg-white">
      {/* Header */}
      <View className="flex-row items-center justify-between px-5 py-4 border-b border-gray-100 bg-white">
        <View className="flex-row items-center gap-3 flex-1 pr-2">
          <Pressable
            onPress={() => {
              haptic.selection();
              onBack();
            }}
            accessibilityLabel="Quay lại giao dịch"
            className="p-2.5 bg-gray-100 rounded-full active:scale-90"
          >
            <ChevronLeft size={20} color="#374151" />
          </Pressable>
          <View className="flex-1 min-w-0">
            <Text
              numberOfLines={1}
              className="text-2xl font-bold font-anton text-[#1A1A1A] uppercase"
              style={{ lineHeight: 28 }}
            >
              ORDER CONTENT
            </Text>
            <View className="flex-row items-center gap-2 mt-0.5">
              <Text className="text-gray-500 text-xs font-semibold">
                Order ID: {order.code || `#${order.id}`}
              </Text>
              <Text className="text-gray-300 text-xs">•</Text>
              <Text className="text-gray-500 text-xs font-semibold">
                {order.createdAt
                  ? new Date(order.createdAt).toLocaleDateString("vi-VN")
                  : "—"}
              </Text>
            </View>
          </View>
        </View>

        <Pressable
          onPress={onClose}
          accessibilityLabel="Đóng"
          className="p-2.5 bg-gray-100 rounded-full active:scale-90"
        >
          <X size={20} color="#374151" />
        </Pressable>
      </View>

      {/* Scrollable Content */}
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#78C841"
            colors={["#78C841"]}
          />
        }
        contentContainerStyle={{
          paddingHorizontal: 14,
          paddingTop: 16,
          paddingBottom: Math.max(insets.bottom, 16) + 28,
          gap: 16,
        }}
      >
        {/* Stats Row */}
        <View className="flex-row items-center justify-between bg-[#111827] p-5 rounded-[28px]">
          <View className="items-center flex-1 border-r border-white/10 px-2">
            <Text className="text-[9px] text-white/40 font-semibold uppercase tracking-[0.2em] mb-1">
              Income
            </Text>
            <Text className="text-lg font-bold text-primary font-anton">
              {formatVnd(order.earnings)}
            </Text>
          </View>
          <View className="items-center flex-1 border-r border-white/10 px-2">
            <Text className="text-[9px] text-white/40 font-semibold uppercase tracking-[0.2em] mb-1">
              Distance
            </Text>
            <Text className="text-lg font-bold text-white font-anton">
              {order.distance}km
            </Text>
          </View>
          <View className="items-center flex-1 px-2">
            <Text className="text-[9px] text-white/40 font-semibold uppercase tracking-[0.2em] mb-1">
              Order Type
            </Text>
            <Text className="text-sm font-bold text-white font-anton uppercase">
              Food
            </Text>
          </View>
        </View>

        {/* Route Details */}
        <View className="bg-white rounded-[32px] p-5 border-2 border-gray-200">
          <View className="flex-row items-center gap-3">
            <View className="w-10 h-10 rounded-2xl bg-gray-100 items-center justify-center">
              <MapPin size={20} color="#9CA3AF" />
            </View>
            <Text className="text-xl font-black font-anton text-[#1A1A1A]">
              DELIVERY ROUTE
            </Text>
          </View>

          <View className="flex-row gap-4 mt-5">
            {/* Visual Route Indicator */}
            <View className="items-center">
              <View className="w-8 h-8 rounded-full bg-lime-100 items-center justify-center">
                <View className="w-2.5 h-2.5 rounded-full bg-primary" />
              </View>
              <View className="flex-1 w-[1px] border-l-2 border-dashed border-gray-300 my-1 min-h-[40px]" />
              <View className="w-8 h-8 rounded-full bg-red-100 items-center justify-center">
                <MapPin size={16} color="#EF4444" />
              </View>
            </View>

            {/* Route Addresses */}
            <View className="flex-1 justify-between py-0.5 gap-4">
              <View>
                <Text className="text-xs font-bold text-primary uppercase tracking-wide mb-1">
                  Restaurant
                </Text>
                <Text
                  numberOfLines={1}
                  className="font-bold text-[#1A1A1A] text-sm mb-0.5"
                >
                  {order.restaurantLocation?.name || "Updating..."}
                </Text>
                <Text
                  numberOfLines={1}
                  className="text-xs text-gray-500 font-medium"
                >
                  {order.restaurantLocation?.address || "Address updating..."}
                </Text>
              </View>

              <View>
                <Text className="text-xs font-bold text-red-500 uppercase tracking-wide mb-1">
                  Delivery Point
                </Text>
                <Text
                  numberOfLines={2}
                  className="font-bold text-[#1A1A1A] text-sm"
                >
                  {order.deliveryLocation?.address || "—"}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Items Section */}
        <View className="bg-white rounded-[32px] p-5 border-2 border-gray-200">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-3">
              <View className="w-10 h-10 rounded-2xl bg-gray-100 items-center justify-center">
                <Package size={20} color="#9CA3AF" />
              </View>
              <Text className="text-xl font-black font-anton text-[#1A1A1A]">
                ORDER INVENTORY
              </Text>
            </View>
            <View className="bg-[#1A1A1A] px-3 py-1 rounded-lg">
              <Text className="text-xs font-bold text-white">
                {order.items.length} items
              </Text>
            </View>
          </View>

          <View className="gap-1">
            {order.items.map((item) => {
              const optionText = item.orderItemOptions?.length
                ? Array.from(
                    new Set(
                      item.orderItemOptions
                        .map((opt) => opt.menuOption?.name)
                        .filter(Boolean)
                    )
                  ).join(", ")
                : "";

              return (
                <View
                  key={item.id}
                  className="flex-row items-center justify-between py-3"
                >
                  <View className="flex-row items-center gap-3.5 flex-1 pr-2">
                    <View className="w-10 h-10 rounded-[14px] bg-gray-100 items-center justify-center shrink-0">
                      <Text className="text-[#1A1A1A] font-anton font-bold text-lg">
                        {item.quantity}x
                      </Text>
                    </View>
                    <View className="flex-1 min-w-0">
                      <Text
                        numberOfLines={1}
                        className="font-bold text-[#1A1A1A] text-sm"
                      >
                        {item.name}
                      </Text>
                      {optionText ? (
                        <Text
                          numberOfLines={2}
                          className="mt-0.5 text-[11px] text-gray-400 font-medium italic"
                        >
                          {optionText}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                  <Text className="font-bold text-[#1A1A1A] text-sm">
                    {formatVnd(item.price)}
                  </Text>
                </View>
              );
            })}
          </View>

          <View className="h-[1px] bg-gray-100 my-4" />

          <View className="gap-3 px-1">
            <View className="flex-row justify-between items-center">
              <Text className="text-sm text-gray-500 font-medium">Subtotal</Text>
              <Text className="text-sm font-bold text-gray-900">
                {formatVnd(order.subtotal)}
              </Text>
            </View>
            <View className="flex-row justify-between items-center">
              <Text className="text-sm text-gray-500 font-medium">
                Delivery Fee
              </Text>
              <Text className="text-sm font-bold text-gray-900">
                {formatVnd(order.fee)}
              </Text>
            </View>

            {order.discount > 0 && (
              <View className="gap-1.5">
                <View className="flex-row justify-between items-center">
                  <View className="flex-row items-center gap-1.5">
                    <Ticket size={14} color="#EF4444" />
                    <Text className="text-sm font-bold text-red-500">
                      Promotion
                    </Text>
                  </View>
                  <Text className="text-sm font-bold text-red-500">
                    -{formatVnd(order.discount)}
                  </Text>
                </View>
                {order.voucherCode && (
                  <View className="self-start px-2 py-0.5 bg-red-50 border border-red-100 rounded-md">
                    <Text className="text-[9px] font-black uppercase tracking-widest text-red-500">
                      {order.voucherCode}
                    </Text>
                  </View>
                )}
              </View>
            )}
          </View>

          <View className="h-[1px] bg-gray-200/60 my-4" />

          <View className="flex-row justify-between items-center pt-1 px-1">
            <Text className="font-bold text-[#1A1A1A] text-base">
              Total Payable
            </Text>
            <Text className="font-anton text-[26px] text-primary">
              {formatVnd(order.total)}
            </Text>
          </View>
        </View>

        {/* Payment Breakdown */}
        <View className="bg-[#1A1A1A] rounded-[32px] p-5 relative overflow-hidden">
          <Text className="text-xs font-black font-anton text-white/30 mb-5 uppercase tracking-[0.3em]">
            PAYMENT AUDIT
          </Text>

          <View className="gap-4">
            <View className="flex-row justify-between items-center">
              <Text className="text-xs font-bold text-white/50 uppercase tracking-widest">
                Gross Earnings
              </Text>
              <Text className="text-sm font-bold text-white/80">
                {formatVnd(grossEarnings)}
              </Text>
            </View>

            <View className="flex-row justify-between items-center">
              <View className="flex-row items-center gap-2">
                <Text className="text-xs font-bold text-red-400 uppercase tracking-widest">
                  System Commission
                </Text>
                <View className="bg-red-400/20 px-1.5 py-0.5 rounded border border-red-400/20">
                  <Text className="text-[9px] font-bold text-red-400">
                    {commissionPct}%
                  </Text>
                </View>
              </View>
              <Text className="text-sm font-bold text-red-400">
                -{formatVnd(order.platformFee || 0)}
              </Text>
            </View>

            <View className="h-[1px] bg-white/10 my-1" />

            <View className="flex-row justify-between items-end">
              <View>
                <Text className="text-[9px] font-black text-primary uppercase tracking-[0.2em] mb-1">
                  Your Net Income
                </Text>
                <Text
                  className="text-3xl font-bold font-anton text-white"
                  style={{ lineHeight: 34 }}
                >
                  {formatVnd(order.earnings)}
                </Text>
              </View>

              <View className="bg-primary px-3 py-1.5 rounded-xl">
                <Text className="text-black text-[10px] font-bold uppercase tracking-widest">
                  Success
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Footer */}
        <View className="items-center pt-2 opacity-30">
          <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.4em]">
            End of report
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
