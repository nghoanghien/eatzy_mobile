import React from "react";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ArrowLeft, MessageSquare } from "@repo/ui";

export default function DriverMessagesRoute() {
  const router = useRouter();

  return (
    <SafeAreaView className="flex-1 bg-[#F7F7F7]" edges={["top"]}>
      <View className="flex-row items-center gap-3 px-4 py-3">
        <Pressable
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full bg-white border border-gray-100 items-center justify-center active:scale-95"
        >
          <ArrowLeft size={20} color="#1A1A1A" />
        </Pressable>
        <Text className="text-2xl font-anton font-bold text-[#1A1A1A]">MESSAGES</Text>
      </View>

      <View className="flex-1 items-center justify-center px-6">
        <View className="w-16 h-16 rounded-full bg-black/5 items-center justify-center mb-4">
          <MessageSquare size={28} color="#1A1A1A" strokeWidth={2.2} />
        </View>
        <Text className="text-lg font-bold text-[#1A1A1A]">Hộp thoại tin nhắn</Text>
        <Text className="text-sm text-gray-500 text-center mt-1">
          Danh sách hội thoại với khách hàng đang được xây dựng
        </Text>
      </View>
    </SafeAreaView>
  );
}
