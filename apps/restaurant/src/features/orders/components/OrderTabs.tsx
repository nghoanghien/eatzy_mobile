import React from "react";
import { View, Text, TouchableOpacity, ScrollView, Modal } from "react-native";
import { Button, cn, haptic } from "@repo/ui";
import { RestaurantTab, RestaurantOrder } from "../hooks/useRestaurantOrders";

export const OrderTabs: React.FC<{
  activeTab: RestaurantTab;
  onTabChange: (tab: RestaurantTab) => void;
  counts: Record<RestaurantTab, number>;
}> = ({ activeTab, onTabChange, counts }) => {
  const tabs: { key: RestaurantTab; label: string }[] = [
    { key: "pending", label: "Chờ xác nhận" },
    { key: "in_progress", label: "Đang chế biến" },
    { key: "waiting_driver", label: "Chờ tài xế lấy" },
  ];

  return (
    <View className="flex-row px-4 py-2 gap-2">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;
        const count = counts[tab.key];
        return (
          <TouchableOpacity
            key={tab.key}
            onPress={() => {
              if (activeTab !== tab.key) {
                haptic.selection();
              }
              onTabChange(tab.key);
            }}
            className={cn(
              "flex-1 py-2 px-1 rounded-full border border-dark-border items-center justify-center flex-row gap-1.5",
              isActive ? "bg-lime-500 border-lime-500" : "bg-dark-card"
            )}
          >
            <Text
              className={cn(
                "text-xs font-bold",
                isActive ? "text-black" : "text-gray-300"
              )}
              numberOfLines={1}
            >
              {tab.label}
            </Text>
            {count > 0 ? (
              <View
                className={cn(
                  "px-1.5 py-0.5 rounded-full",
                  isActive ? "bg-black" : "bg-lime-500/20"
                )}
              >
                <Text className="text-[10px] font-black text-lime-400">
                  {count}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

export const OrderCard: React.FC<{
  order: RestaurantOrder;
  onSelect: () => void;
  onAccept?: () => void;
  onFinish?: () => void;
  formatVnd: (val: number) => string;
}> = React.memo(({ order, onSelect, onAccept, onFinish, formatVnd }) => {
  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onSelect}
      className="mx-4 mb-3 p-4 bg-dark-card border border-dark-border rounded-3xl gap-3 shadow-lg"
    >
      <View className="flex-row justify-between items-center pb-2 border-b border-dark-border/60">
        <View className="flex-row items-center gap-2">
          <Text className="text-white font-black text-base">#{order.id}</Text>
          <Text className="text-gray-400 text-xs">• {order.createdAt}</Text>
        </View>
        <Text className="text-lime-400 font-extrabold text-base">
          {formatVnd(order.totalAmount)}
        </Text>
      </View>

      <View className="gap-1">
        <Text className="text-gray-300 text-xs font-semibold">
          Khách hàng: {order.customerName}
        </Text>
        <Text className="text-gray-400 text-xs" numberOfLines={1}>
          Địa chỉ: {order.deliveryAddress}
        </Text>
      </View>

      <View className="bg-dark-surface p-2.5 rounded-2xl gap-1">
        {order.items.map((item, i) => (
          <View key={i} className="flex-row justify-between items-center">
            <Text className="text-white text-xs font-medium">
              {item.quantity}x {item.name}
            </Text>
            <Text className="text-gray-400 text-xs">{formatVnd(item.price * item.quantity)}</Text>
          </View>
        ))}
      </View>

      <View className="flex-row justify-between items-center pt-1">
        <Text className="text-gray-400 text-xs font-semibold">Chi tiết đơn »</Text>
        {order.status === "pending" && onAccept ? (
          <Button
            variant="primary"
            size="sm"
            onPress={() => {
              haptic.success();
              onAccept();
            }}
          >
            Nhận đơn & Nấu
          </Button>
        ) : null}
        {order.status === "in_progress" && onFinish ? (
          <Button
            variant="secondary"
            size="sm"
            onPress={() => {
              haptic.medium();
              onFinish();
            }}
          >
            Món đã xong
          </Button>
        ) : null}
        {order.status === "waiting_driver" ? (
          <View className="bg-lime-500/10 border border-lime-500/30 px-3 py-1.5 rounded-full">
            <Text className="text-lime-400 text-xs font-bold">Tài xế đang đến...</Text>
          </View>
        ) : null}
      </View>
    </TouchableOpacity>
  );
});

export const OrderDetailModal: React.FC<{
  order: RestaurantOrder | null;
  onClose: () => void;
  formatVnd: (val: number) => string;
}> = ({ order, onClose, formatVnd }) => {
  if (!order) return null;

  return (
    <Modal transparent animationType="slide" visible={Boolean(order)}>
      <View className="flex-1 bg-black/75 justify-end">
        <View className="bg-dark-card border-t border-dark-border rounded-t-4xl p-6 gap-4 max-h-[80%]">
          <View className="flex-row justify-between items-center pb-3 border-b border-dark-border">
            <View>
              <Text className="text-lime-400 font-extrabold text-xs uppercase tracking-wider">
                Chi tiết đơn bếp
              </Text>
              <Text className="text-white font-black text-xl">#{order.id}</Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              className="w-8 h-8 rounded-full bg-dark-border items-center justify-center"
            >
              <Text className="text-gray-300 font-bold">✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView className="gap-3">
            <View className="bg-dark-surface p-4 rounded-2xl gap-2">
              <Text className="text-white font-bold text-sm">Thông tin khách hàng</Text>
              <Text className="text-gray-300 text-xs">Tên: {order.customerName}</Text>
              <Text className="text-gray-300 text-xs">SĐT: {order.customerPhone}</Text>
              <Text className="text-gray-300 text-xs">Địa chỉ: {order.deliveryAddress}</Text>
            </View>

            <View className="bg-dark-surface p-4 rounded-2xl gap-2.5">
              <Text className="text-white font-bold text-sm">Danh sách món ăn ({order.items.length})</Text>
              {order.items.map((it, idx) => (
                <View key={idx} className="pb-2 border-b border-dark-border/40 gap-1">
                  <View className="flex-row justify-between items-center">
                    <Text className="text-white font-bold text-xs">
                      {it.quantity}x {it.name}
                    </Text>
                    <Text className="text-lime-400 font-bold text-xs">
                      {formatVnd(it.price * it.quantity)}
                    </Text>
                  </View>
                  {it.notes ? (
                    <Text className="text-amber-400 text-[11px] italic">Ghi chú: {it.notes}</Text>
                  ) : null}
                </View>
              ))}
            </View>
          </ScrollView>

          <Button variant="primary" size="lg" onPress={onClose}>
            Đóng
          </Button>
        </View>
      </View>
    </Modal>
  );
};
