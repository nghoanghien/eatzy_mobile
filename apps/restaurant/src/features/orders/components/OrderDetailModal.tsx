import React from "react";
import { View, Text, TouchableOpacity, ScrollView, Modal } from "react-native";
import { Button } from "@repo/ui";
import { RestaurantOrder } from "../hooks/useRestaurantOrders";

export interface OrderDetailModalProps {
  order: RestaurantOrder | null;
  onClose: () => void;
  formatVnd: (val: number) => string;
}

export const OrderDetailModal: React.FC<OrderDetailModalProps> = ({
  order,
  onClose,
  formatVnd,
}) => {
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
              <Text className="text-white font-bold text-sm">
                Danh sách món ăn ({order.items.length})
              </Text>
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

export default OrderDetailModal;
