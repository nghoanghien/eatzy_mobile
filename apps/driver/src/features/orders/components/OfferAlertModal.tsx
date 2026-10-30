import React from "react";
import { View, Text } from "react-native";
import { Button, haptic, Sheet, SheetFooter } from "@repo/ui";
import { DriverOrderOffer } from "../hooks/useDriverOrders";

export const OfferAlertModal: React.FC<{
  offer: DriverOrderOffer | null;
  countdown: number;
  onAccept: () => void;
  onReject: () => void;
  formatVnd: (val: number) => string;
}> = ({ offer, countdown, onAccept, onReject, formatVnd }) => {
  const handleAccept = () => {
    haptic.success();
    onAccept();
  };

  const handleReject = () => {
    haptic.light();
    onReject();
  };

  return (
    <Sheet
      visible={Boolean(offer)}
      onClose={handleReject}
      dismissible={false}
      enableDynamicSizing={true}
      title="Đơn hàng mới phù hợp!"
      subtitle={offer ? `Phí giao: +${formatVnd(offer.deliveryFee)}` : undefined}
      headerRight={
        <View className="w-10 h-10 rounded-full bg-lime-500/20 border border-lime-500 items-center justify-center">
          <Text className="text-lime-400 font-black text-sm">{countdown}s</Text>
        </View>
      }
      footer={
        <SheetFooter>
          <View className="flex-row gap-3">
            <Button variant="outline" size="lg" onPress={handleReject} className="flex-1">
              Bỏ qua
            </Button>
            <Button variant="primary" size="lg" onPress={handleAccept} className="flex-1">
              Nhận cuốc
            </Button>
          </View>
        </SheetFooter>
      }
    >
      {offer && (
        <View className="p-5 gap-4">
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
        </View>
      )}
    </Sheet>
  );
};

export default OfferAlertModal;
