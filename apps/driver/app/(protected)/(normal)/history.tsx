import React from "react";
import { View, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { History } from "@repo/ui";

export default function DriverHistoryPage() {
  return (
    <SafeAreaView className="flex-1 bg-[#F7F7F7]" edges={["top"]}>
      <View className="flex-1 items-center justify-center px-6 pb-28">
        <View className="w-16 h-16 rounded-full bg-black/5 items-center justify-center mb-4">
          <History size={28} color="#1A1A1A" strokeWidth={2.2} />
        </View>
        <Text className="text-2xl font-bold text-[#1A1A1A] tracking-tight">
          ORDERS HISTORY
        </Text>
        <Text className="text-sm text-gray-500 text-center mt-1">
          Lịch sử đơn hàng tài xế đang được xây dựng
        </Text>
      </View>
    </SafeAreaView>
  );
}
