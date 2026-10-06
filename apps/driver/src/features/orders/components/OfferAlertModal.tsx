import React from "react";
import { View, Text, Modal } from "react-native";
import { Button, haptic } from "@repo/ui";
import { DriverOrderOffer } from "../hooks/useDriverOrders";

export const OfferAlertModal: React.FC<{
  offer: DriverOrderOffer | null;
  countdown: number;
  onAccept: () => void;
  onReject: () => void;
  formatVnd: (val: number) => string;
}> = ({ offer, countdown, onAccept, onReject, formatVnd }) => {
  if (!offer) return null;

  const handleAccept = () => {
    haptic.success();
    onAccept();
  };

  const handleReject = () => {
    haptic.light();
    onReject();
  };

  return (
    <Modal transparent animationType="slide" visible={Boolean(offer)}>
      <View className="flex-1 bg-black/80 justify-end p-4 pb-8">
        <View className="bg-dark-card border-2 border-lime-500 rounded-3xl p-5 gap-4 shadow-2xl">
          <View className="flex-row justify-between items-center pb-3 border-b border-dark-border">
            <View>
              <Text className="text-lime-400 font-extrabold text-xs uppercase tracking-wider">
                Đơn hàng mới phù hợp!
              </Text>
              <Text className="text-white font-black text-xl mt-0.5">
                +{formatVnd(offer.deliveryFee)}
              </Text>
            </View>
            <View className="w-12 h-12 rounded-full bg-lime-500/20 border border-lime-500 items-center justify-center">
              <Text className="text-lime-400 font-black text-base">{countdown}s</Text>
            </View>
          </View>

          <View className="gap-3">
            <View className="flex-row items-start gap-2.5">
              <Text className="text-sm mt-0.5">🏪</Text>
              <View className="flex-1">
                <Text className="text-white font-bold text-sm">{offer.restaurantName}</Text>
                <Text className="text-gray-400 text-xs">{offer.restaurantAddress}</Text>
              </View>
            </View>

            <View className="flex-row items-start gap-2.5">
              <Text className="text-sm mt-0.5">📍</Text>
              <View className="flex-1">
                <Text className="text-white font-bold text-sm">{offer.customerName}</Text>
                <Text className="text-gray-400 text-xs">{offer.customerAddress}</Text>
              </View>
            </View>
          </View>

          <View className="flex-row items-center justify-between py-2 px-3 bg-dark-surface rounded-xl border border-dark-border">
            <Text className="text-gray-300 text-xs">Khoảng cách: {offer.distanceKm} km</Text>
            <Text className="text-gray-300 text-xs">{offer.itemsCount} món ăn</Text>
          </View>

          <View className="flex-row gap-3 mt-1">
            <Button variant="outline" size="lg" onPress={handleReject} className="flex-1">
              Bỏ qua
            </Button>
            <Button variant="primary" size="lg" onPress={handleAccept} className="flex-1">
              Nhận cuốc
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default OfferAlertModal;
