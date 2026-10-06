import React from "react";
import { View, Text } from "react-native";
import { Button, Sheet, SheetScrollView, SheetFooter } from "@repo/ui";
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
  return (
    <Sheet
      visible={Boolean(order)}
      onClose={onClose}
      title={order ? `Chi tiết đơn bếp #${order.id}` : undefined}
      subtitle={order ? `Khách: ${order.customerName}` : undefined}
      snapPoints={["60%", "90%"]}
      footer={
        <SheetFooter>
          <Button variant="primary" size="lg" onPress={onClose} className="w-full">
            Đóng
          </Button>
        </SheetFooter>
      }
    >
      {order && (
        <SheetScrollView className="p-4 gap-3">
          <View className="bg-dark-surface p-4 rounded-2xl gap-2 border border-dark-border/60">
            <Text className="text-white font-bold text-sm">Thông tin khách hàng</Text>
            <Text className="text-gray-300 text-xs">Tên: {order.customerName}</Text>
            <Text className="text-gray-300 text-xs">SĐT: {order.customerPhone}</Text>
            <Text className="text-gray-300 text-xs">Địa chỉ: {order.deliveryAddress}</Text>
          </View>

          <View className="bg-dark-surface p-4 rounded-2xl gap-2.5 border border-dark-border/60 mb-6">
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
        </SheetScrollView>
      )}
    </Sheet>
  );
};

export default OrderDetailModal;
