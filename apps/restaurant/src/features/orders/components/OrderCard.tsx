import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Button, cn, haptic } from "@repo/ui";
import { RestaurantOrder } from "../hooks/useRestaurantOrders";

export interface OrderCardProps {
  order: RestaurantOrder;
  selected?: boolean;
  pending?: boolean;
  onSelect: (orderId?: string) => void;
  onAccept?: (orderId?: string) => void;
  onFinish?: (orderId?: string) => void;
  formatVnd: (val: number) => string;
}

export const OrderCard: React.FC<OrderCardProps> = React.memo(
  ({
    order,
    selected = false,
    pending = false,
    onSelect,
    onAccept,
    onFinish,
    formatVnd,
  }) => {
    const handleSelect = React.useCallback(() => {
      onSelect(order.id);
    }, [onSelect, order.id]);

    const handleAccept = React.useCallback(() => {
      haptic.success();
      onAccept?.(order.id);
    }, [onAccept, order.id]);

    const handleFinish = React.useCallback(() => {
      haptic.medium();
      onFinish?.(order.id);
    }, [onFinish, order.id]);

    return (
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={handleSelect}
        className={cn(
          "mx-4 mb-3 p-4 border rounded-3xl gap-3 shadow-lg",
          selected
            ? "bg-dark-card border-lime-500 ring-1 ring-lime-500"
            : "bg-dark-card border-dark-border"
        )}
      >
        <View className="flex-row justify-between items-center pb-2 border-b border-dark-border/60">
          <View className="flex-row items-center gap-2">
            <Text className={cn("font-black text-base", selected ? "text-lime-400" : "text-white")}>
              #{order.id}
            </Text>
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
              isLoading={pending}
              disabled={pending}
              onPress={handleAccept}
            >
              Nhận đơn & Nấu
            </Button>
          ) : null}
          {order.status === "in_progress" && onFinish ? (
            <Button
              variant="secondary"
              size="sm"
              isLoading={pending}
              disabled={pending}
              onPress={handleFinish}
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
  }
);

OrderCard.displayName = "OrderCard";

export default OrderCard;
