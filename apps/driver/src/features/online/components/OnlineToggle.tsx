import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { cn, haptic } from "@repo/ui";

export const OnlineToggle: React.FC<{
  isOnline: boolean;
  onToggle: () => void;
}> = ({ isOnline, onToggle }) => {
  const handleToggle = () => {
    if (isOnline) {
      haptic.selection();
    } else {
      haptic.medium();
    }
    onToggle();
  };

  return (
    <View className="p-4 bg-dark-card border-b border-dark-border flex-row items-center justify-between">
      <View className="flex-row items-center gap-3">
        <View
          className={cn(
            "w-4 h-4 rounded-full",
            isOnline ? "bg-lime-500 shadow-lg shadow-lime-500/50" : "bg-gray-600"
          )}
        />
        <View>
          <Text className="text-white font-extrabold text-base tracking-tight">
            {isOnline ? "Đang Sẵn Sàng Nhận Đơn" : "Đang Ngoại Tuyến"}
          </Text>
          <Text className="text-gray-400 text-xs mt-0.5">
            {isOnline ? "Hệ thống đang quét đơn hàng gần bạn..." : "Bật trực tuyến để nhận đơn hàng mới"}
          </Text>
        </View>
      </View>

      <TouchableOpacity
        onPress={handleToggle}
        activeOpacity={0.85}
        className={cn(
          "px-4 py-2 rounded-full border items-center justify-center",
          isOnline
            ? "bg-lime-500/10 border-lime-500/40"
            : "bg-dark-border border-dark-border"
        )}
      >
        <Text
          className={cn(
            "text-xs font-extrabold",
            isOnline ? "text-lime-400" : "text-gray-300"
          )}
        >
          {isOnline ? "Nghỉ ngơi" : "Bật Online"}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

export default OnlineToggle;
