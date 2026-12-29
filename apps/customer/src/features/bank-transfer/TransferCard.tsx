import React from "react";
import { Text, View } from "react-native";
import { formatVnd } from "@repo/lib";
import type { OrderResponse } from "@repo/types";
import { ChevronRight, Pressable, QrCode } from "@repo/ui";

interface TransferCardProps {
  order: OrderResponse;
  onPress: (order: OrderResponse) => void;
}

/** On an order that is not paid yet: the way back to its QR code. */
export function TransferCard({ order, onPress }: TransferCardProps) {
  return (
    <Pressable
      onPress={() => onPress(order)}
      accessibilityRole="button"
      accessibilityLabel="Show the QR code to pay"
      className="flex-row items-center gap-4 rounded-[28px] bg-[#1A1A1A] p-4 active:scale-[0.98]"
      style={{ boxShadow: "0 10px 20px -6px rgba(0,0,0,0.25)" }}
    >
      <View className="h-12 w-12 items-center justify-center rounded-2xl bg-lime-400">
        <QrCode size={24} color="#1A2E05" />
      </View>
      <View className="min-w-0 flex-1">
        <Text className="text-base font-bold text-white">Pay {formatVnd(order.totalAmount)}</Text>
        <Text numberOfLines={1} className="mt-0.5 text-xs font-medium text-gray-400">
          Scan the QR or open your bank
        </Text>
      </View>
      <ChevronRight size={20} color="#A3E635" strokeWidth={3} />
    </Pressable>
  );
}
