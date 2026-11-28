import React, { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { useRouter } from "expo-router";
import type { OrderItemResponse, OrderResponse } from "@repo/types";
import { formatVnd } from "@repo/lib";
import { MapPin, MessageSquare, MotiView, Package, ShieldCheck, User, XCircle, Pressable } from "@repo/ui";
import { Scrim } from "@repo/app-ui";
import { useOrderChatCount } from "@repo/app-ui/chat";
import { DriverSearch } from "./DriverSearch";

interface OrderDetailsContentProps {
  order: OrderResponse;
  showCancelReasons: boolean;
  setShowCancelReasons: (show: boolean) => void;
  onCancel: () => void;
  onConfirmCancel: (reason: string) => void;
  cancellationReasons: string[];
  /** Hide the cancel flow (history / read-only usage). */
  readOnly?: boolean;
  /** On screen, not only drawn already. */
  isActive?: boolean;
}

/** The driver who was found is shown this long, before the plain card takes over. */
const FOUND_FOR = 6000;
const OVER = ["DELIVERED", "CANCELLED", "REJECTED"];

/** Whether a driver is being looked for, or was found a moment ago. */
function useDriverSearch({ driver, orderStatus }: OrderResponse, readOnly: boolean) {
  const isWaiting = !readOnly && !driver && !OVER.includes(orderStatus);
  const [isShown, setIsShown] = useState(isWaiting);
  useEffect(() => {
    if (isWaiting) return setIsShown(true);
    const timer = setTimeout(() => setIsShown(false), FOUND_FOR);
    return () => clearTimeout(timer);
  }, [isWaiting]);
  return isWaiting || (isShown && !!driver && !OVER.includes(orderStatus));
}

const CARD = "bg-white rounded-[28px] border border-gray-100/50";
const SMALL_SHADOW = { boxShadow: "0 1px 2px rgba(0,0,0,0.05)" } as const;
const SHADOW = { boxShadow: "0 4px 20px rgba(0,0,0,0.03)" } as const;

/** Driver, route, items, bill and cancel flow — the body of the order detail drawer. */
export default function OrderDetailsContent({
  order,
  showCancelReasons,
  setShowCancelReasons,
  onCancel,
  onConfirmCancel,
  cancellationReasons,
  readOnly = false,
  isActive = true,
}: OrderDetailsContentProps) {
  const router = useRouter();
  const msgCount = useOrderChatCount(order.id);
  const canCancel = !readOnly && (order.orderStatus === "PENDING" || order.orderStatus === "PLACED");
  const isSearchShown = useDriverSearch(order, readOnly);
  const openChat = () => router.push({ pathname: "/messages", params: { orderId: String(order.id), from: "detail" } });

  return (
    <View className="gap-3 pb-4">
      {/* Driver card */}
      {isSearchShown ? (
        <DriverSearch
          key={order.id}
          order={order}
          isActive={isActive}
          onCancel={canCancel ? onCancel : undefined}
          onMessage={openChat}
        />
      ) : (
        <View className={`${CARD} p-5`} style={SHADOW}>
          {order.driver ? (
            <View className="flex-row items-center justify-between gap-4">
              <View className="flex-row items-center gap-4 flex-1 min-w-0">
                <View className="w-12 h-12 rounded-2xl bg-gray-100 items-center justify-center border border-gray-200">
                  <User size={24} color="#9CA3AF" />
                </View>
                <View className="flex-1 min-w-0">
                  <Text className="text-xs font-bold text-gray-400 uppercase tracking-wider">Driver</Text>
                  <Text numberOfLines={1} className="font-bold text-[#1A1A1A] text-base">
                    {order.driver.name}
                  </Text>
                  <View className="flex-row items-center gap-2 mt-0.5">
                    {order.driver.vehicleType ? (
                      <Text
                        numberOfLines={1}
                        className="flex-shrink text-xs font-medium text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded overflow-hidden"
                      >
                        {order.driver.vehicleType}
                      </Text>
                    ) : null}
                    {order.driver.vehicleLicensePlate ? (
                      <Text className="text-xs font-bold text-[#1A1A1A]">{order.driver.vehicleLicensePlate}</Text>
                    ) : null}
                  </View>
                </View>
              </View>
              <Pressable
                onPress={openChat}
                className="relative w-10 h-10 rounded-full bg-gray-100 items-center justify-center border border-gray-200 active:scale-95"
                style={SMALL_SHADOW}
              >
                <MessageSquare size={18} color="#4B5563" strokeWidth={2.4} />
                {msgCount > 0 && (
                  <View className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-primary items-center justify-center border border-white">
                    <Text className="text-black text-[9px] font-black">{msgCount}</Text>
                  </View>
                )}
              </Pressable>
            </View>
          ) : (
            <View className="flex-row items-center gap-4">
              <View className="w-12 h-12 rounded-2xl bg-gray-100 items-center justify-center border border-gray-200">
                <User size={24} color="#9CA3AF" />
              </View>
              <View className="flex-1">
                <Text className="text-xs font-bold text-gray-400 uppercase tracking-wider">Driver</Text>
                <Text className="font-bold text-gray-500 text-sm">No driver for this order</Text>
              </View>
            </View>
          )}
        </View>
      )}

      {/* Delivery route */}
      <View className={`${CARD} overflow-hidden`} style={SHADOW}>
        <View className="px-6 py-4 border-b border-gray-50 flex-row items-center gap-2 bg-gray-50/30">
          <MapPin size={20} color="#9CA3AF" />
          <Text className="font-bold text-base text-[#1A1A1A]">Delivery route</Text>
        </View>
        <View className="p-5 flex-row gap-4">
          <View className="items-center">
            <View className="w-8 h-8 rounded-full bg-lime-100 items-center justify-center" style={SMALL_SHADOW}>
              <View className="w-2.5 h-2.5 rounded-full bg-primary" />
            </View>
            <View className="flex-1 my-1 border-l-2 border-dotted border-gray-300" />
            <View className="w-8 h-8 rounded-full bg-red-100 items-center justify-center" style={SMALL_SHADOW}>
              <MapPin size={16} color="#EF4444" />
            </View>
          </View>
          <View className="flex-1 justify-between" style={{ minHeight: 100 }}>
            <View className="pb-4">
              <Text className="text-xs font-bold text-primary uppercase tracking-wide mb-1">Restaurant</Text>
              <Text numberOfLines={1} className="font-bold text-[#1A1A1A] text-sm mb-0.5">
                {order.restaurant?.name}
              </Text>
              <Text numberOfLines={1} className="text-xs text-gray-500 font-medium">
                {order.restaurant?.address ?? "Updating..."}
              </Text>
            </View>
            <View>
              <Text className="text-xs font-bold text-red-500 uppercase tracking-wide mb-1">Delivery point</Text>
              <Text numberOfLines={2} className="font-bold text-[#1A1A1A] text-sm">
                {order.deliveryAddress}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Items & bill */}
      <View className="bg-white rounded-[32px] overflow-hidden border border-gray-100/50" style={SHADOW}>
        <View className="px-6 py-5 border-b border-gray-50 flex-row items-center justify-between bg-gray-50/30">
          <View className="flex-row items-center gap-2">
            <Package size={20} color="#9CA3AF" />
            <Text className="font-bold text-base text-[#1A1A1A]">Order details</Text>
          </View>
          <Text className="text-xs font-bold bg-[#1A1A1A] text-white px-2.5 py-1 rounded-lg overflow-hidden">
            {order.orderItems?.length ?? 0} items
          </Text>
        </View>

        <View className="p-2">
          {order.orderItems?.map((item: OrderItemResponse, idx: number) => (
            <View key={idx} className="flex-row items-center justify-between p-3">
              <View className="flex-row items-center gap-3 flex-1 min-w-0">
                <View className="w-9 h-9 rounded-[12px] bg-gray-100 items-center justify-center" style={SMALL_SHADOW}>
                  <Text className="text-[#1A1A1A] font-anton text-base">{item.quantity}x</Text>
                </View>
                <Text numberOfLines={1} className="flex-1 font-bold text-[#1A1A1A] text-sm">
                  {item.dish?.name}
                </Text>
              </View>
              <Text className="pl-2 font-bold text-[#1A1A1A] text-sm">{formatVnd(item.priceAtPurchase)}</Text>
            </View>
          ))}
        </View>

        <View className="bg-gray-50/50 p-6 gap-3 border-t border-gray-100">
          <View className="flex-row justify-between items-center">
            <Text className="text-gray-500 font-medium text-sm">Subtotal</Text>
            <Text className="font-bold text-gray-900 text-sm">{formatVnd(order.subtotal)}</Text>
          </View>
          <View className="flex-row justify-between items-center">
            <Text className="text-gray-500 font-medium text-sm">Delivery fee</Text>
            <Text className="font-bold text-gray-900 text-sm">{formatVnd(order.deliveryFee)}</Text>
          </View>
          {(order.discountAmount ?? 0) > 0 && (
            <View className="flex-row justify-between items-center">
              <Text className="text-gray-500 font-medium text-sm">Discount</Text>
              <Text className="font-bold text-primary text-sm">-{formatVnd(order.discountAmount ?? 0)}</Text>
            </View>
          )}
          <View className="h-px bg-gray-200 my-1" />
          <View className="flex-row justify-between items-center">
            <Text className="font-bold text-[#1A1A1A] text-base">Total</Text>
            <Text className="font-anton text-2xl text-primary">{formatVnd(order.totalAmount)}</Text>
          </View>
        </View>
      </View>

      {/* Safety banner */}
      <View className="border border-lime-100/50 p-4 rounded-[24px] overflow-hidden flex-row items-center gap-3">
        <Scrim to="r" from="#F7FEE7" end="#FFFFFF" />
        <View className="w-8 h-8 rounded-full bg-lime-100 items-center justify-center">
          <ShieldCheck size={16} color="#78C841" />
        </View>
        <Text className="flex-1 text-xs text-primary leading-[18px] font-medium">
          Order protected by Eatzy Guarantee. <Text className="font-bold">Learn more</Text>
        </Text>
      </View>

      {/* Cancel flow */}
      {canCancel && (
        <View className="mt-1">
          {!showCancelReasons ? (
            <Pressable
              onPress={onCancel}
              className="h-12 rounded-[20px] bg-white border border-red-100 flex-row items-center justify-center gap-2 active:scale-[0.98]"
              style={SMALL_SHADOW}
            >
              <XCircle size={20} color="#EF4444" />
              <Text className="text-red-500 font-bold text-sm">Cancel this order</Text>
            </Pressable>
          ) : (
            <MotiView
              from={{ opacity: 0, translateY: 10 }}
              animate={{ opacity: 1, translateY: 0 }}
              className="bg-white rounded-[28px] p-5 border border-red-100 gap-4"
              style={{ boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1)" }}
            >
              <View className="flex-row items-center justify-between border-b border-gray-50 pb-3">
                <Text className="text-lg font-semibold text-[#1A1A1A] uppercase flex-1 pr-2">
                  Why do you want to cancel?
                </Text>
                <Pressable onPress={() => setShowCancelReasons(false)}>
                  <Text className="text-xs font-bold text-gray-400 uppercase tracking-wider">Go back</Text>
                </Pressable>
              </View>
              <View className="gap-2">
                {cancellationReasons.map((reason) => (
                  <Pressable
                    key={reason}
                    onPress={() => onConfirmCancel(reason)}
                    className="p-4 rounded-xl flex-row justify-between items-center active:bg-red-50"
                  >
                    <Text className="flex-1 text-gray-700 font-bold text-sm">{reason}</Text>
                    <View className="w-4 h-4 rounded-full border border-gray-200" />
                  </Pressable>
                ))}
              </View>
              <Pressable
                onPress={() => setShowCancelReasons(false)}
                className="py-3 rounded-xl bg-gray-50 items-center"
              >
                <Text className="text-gray-400 text-xs font-bold uppercase tracking-widest">Keep order</Text>
              </Pressable>
            </MotiView>
          )}
        </View>
      )}
    </View>
  );
}

export function OrderDetailsLoading() {
  return (
    <View className="items-center justify-center py-16">
      <ActivityIndicator color="#78C841" />
    </View>
  );
}
