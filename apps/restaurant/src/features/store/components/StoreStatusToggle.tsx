import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { cn, useSwipeConfirmation } from "@repo/ui";

export const StoreStatusToggle: React.FC<{
  isOpen: boolean;
  onToggle: (open: boolean) => void;
}> = ({ isOpen, onToggle }) => {
  const { confirm } = useSwipeConfirmation();

  const handlePress = () => {
    confirm({
      title: isOpen ? "Xác nhận đóng cửa quán?" : "Mở quán đón khách?",
      description: isOpen
        ? "Khi đóng quán, khách hàng sẽ không thể đặt món cho đến khi bạn mở lại."
        : "Quán sẽ xuất hiện trên ứng dụng khách hàng và sẵn sàng nhận đơn mới.",
      confirmText: isOpen ? "Quẹt để đóng quán" : "Quẹt để mở quán",
      type: isOpen ? "warning" : "success",
      onConfirm: () => {
        onToggle(!isOpen);
      },
    });
  };

  return (
    <View className="p-4 bg-dark-card border-b border-dark-border flex-row items-center justify-between">
      <View className="flex-row items-center gap-3">
        <View
          className={cn(
            "w-4 h-4 rounded-full",
            isOpen ? "bg-lime-500 shadow-lg shadow-lime-500/50" : "bg-red-500"
          )}
        />
        <View>
          <Text className="text-white font-extrabold text-base tracking-tight">
            {isOpen ? "Quán Đang Mở Cửa" : "Quán Đang Đóng Cửa"}
          </Text>
          <Text className="text-gray-400 text-xs mt-0.5">
            {isOpen ? "Sẵn sàng nhận & chế biến đơn hàng mới" : "Tạm ngưng nhận đơn đặt món mới"}
          </Text>
        </View>
      </View>

      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.85}
        className={cn(
          "px-4 py-2 rounded-full border items-center justify-center",
          isOpen
            ? "bg-red-500/10 border-red-500/40"
            : "bg-lime-500/10 border-lime-500/40"
        )}
      >
        <Text
          className={cn(
            "text-xs font-extrabold",
            isOpen ? "text-red-400" : "text-lime-400"
          )}
        >
          {isOpen ? "Đóng quán" : "Mở quán"}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

export const StoreSummaryBanner: React.FC<{
  todayRevenue: number;
  totalOrders: number;
  formatVnd: (val: number) => string;
}> = ({ todayRevenue, totalOrders, formatVnd }) => {
  return (
    <View className="mx-4 my-3 p-4 bg-dark-card border border-dark-border rounded-3xl flex-row justify-around items-center shadow-lg">
      <View className="items-center">
        <Text className="text-gray-400 text-xs font-medium">Doanh thu hôm nay</Text>
        <Text className="text-lime-400 font-black text-lg mt-0.5">{formatVnd(todayRevenue)}</Text>
      </View>
      <View className="w-[1px] h-8 bg-dark-border" />
      <View className="items-center">
        <Text className="text-gray-400 text-xs font-medium">Tổng đơn hàng</Text>
        <Text className="text-white font-black text-lg mt-0.5">{totalOrders} đơn</Text>
      </View>
    </View>
  );
};

export default StoreStatusToggle;
