import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { SwipeToConfirm, MessageSquare } from "@repo/ui";
import { DriverOrderOffer, OrderStep } from "../hooks/useDriverOrders";

export const ActiveOrderCard: React.FC<{
  order: DriverOrderOffer;
  step: OrderStep;
  onAdvance: () => void;
  formatVnd: (val: number) => string;
}> = ({ order, step, onAdvance, formatVnd }) => {
  const router = useRouter();
  const getStepDetails = () => {
    switch (step) {
      case "to_restaurant":
        return {
          title: "Đang di chuyển tới quán",
          targetName: order.restaurantName,
          targetAddress: order.restaurantAddress,
          badge: "Điểm lấy món",
          swipeText: "Quẹt khi đã tới quán",
        };
      case "picking_up":
        return {
          title: "Đang chờ nhà hàng chuẩn bị",
          targetName: order.restaurantName,
          targetAddress: `${order.itemsCount} món đã sẵn sàng`,
          badge: "Lấy món",
          swipeText: "Quẹt khi đã nhận đủ món",
        };
      case "delivering":
        return {
          title: "Đang giao tới khách hàng",
          targetName: order.customerName,
          targetAddress: order.customerAddress,
          badge: "Điểm giao món",
          swipeText: "Quẹt khi giao thành công",
        };
      case "completed":
        return {
          title: "Đơn hàng hoàn tất!",
          targetName: "Tuyệt vời!",
          targetAddress: `Đã cộng ${formatVnd(order.deliveryFee)} vào ví tài xế`,
          badge: "Thành công",
          swipeText: "Hoàn tất",
        };
    }
  };

  const details = getStepDetails();

  return (
    <View className="m-4 bg-dark-card border-2 border-lime-500/60 rounded-3xl p-5 gap-4 shadow-2xl">
      <View className="flex-row justify-between items-center pb-3 border-b border-dark-border">
        <View>
          <Text className="text-lime-400 font-bold text-xs uppercase tracking-wider">
            {details.title}
          </Text>
          <Text className="text-white font-extrabold text-base mt-0.5">Mã đơn: {order.id}</Text>
        </View>
        <Text className="text-lime-400 font-extrabold text-base">
          {formatVnd(order.deliveryFee)}
        </Text>
      </View>

      <View className="gap-1">
        <View className="flex-row items-center gap-2">
          <View className="bg-lime-500/20 border border-lime-500/40 px-2 py-0.5 rounded-full">
            <Text className="text-lime-400 text-[10px] font-bold">{details.badge}</Text>
          </View>
          <Text className="text-white font-bold text-sm">{details.targetName}</Text>
        </View>
        <Text className="text-gray-400 text-xs">{details.targetAddress}</Text>
      </View>

      <View className="flex-row items-center justify-between pt-1">
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() =>
            router.push({
              pathname: "/(protected)/chat",
              params: {
                orderId: String(order.id),
                customerName: order.customerName,
                customerPhone: "0912345678",
              },
            })
          }
          className="flex-row items-center bg-dark-surface border border-dark-border px-3.5 py-2 rounded-full gap-1.5"
        >
          <MessageSquare size={14} color="#84CC16" />
          <Text className="text-white text-xs font-bold">Nhắn tin cho khách</Text>
        </TouchableOpacity>
      </View>

      {step !== "completed" ? (
        <SwipeToConfirm text={details.swipeText} onComplete={onAdvance} type="primary" />
      ) : (
        <View className="p-3 bg-lime-500/20 border border-lime-500 rounded-2xl items-center">
          <Text className="text-lime-400 font-bold text-sm">Đơn hàng đã hoàn tất! +{formatVnd(order.deliveryFee)}</Text>
        </View>
      )}
    </View>
  );
};

export default ActiveOrderCard;
