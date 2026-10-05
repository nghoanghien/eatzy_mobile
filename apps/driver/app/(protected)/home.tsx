import React, { useState } from "react";
import { View, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ModernHeader } from "@repo/ui";
import { useRouter } from "expo-router";
import { useAuthStore } from "@repo/store";
import { OnlineToggle, RadarSearching } from "../../src/features/online";
import { DriverMapSimulation } from "../../src/features/map";
import {
  ActiveOrderCard,
  OfferAlertModal,
  useDriverOrders,
} from "../../src/features/orders";

export default function DriverHomeRoute() {
  const router = useRouter();
  const { logout, user } = useAuthStore();
  const [isOnline, setIsOnline] = useState(true);

  const {
    offer,
    countdown,
    activeOrder,
    currentStep,
    acceptOffer,
    rejectOffer,
    advanceStep,
    formatVnd,
  } = useDriverOrders(isOnline);

  return (
    <SafeAreaView className="flex-1 bg-dark" edges={["top"]}>
      <ModernHeader
        title={user?.name || "Tài xế Eatzy"}
        subtitle="Hệ thống điều phối chuyến xe"
        rightAction={{
          label: "Đăng xuất",
          onPress: () => {
            logout();
            router.replace("/(public)/login");
          },
        }}
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="pb-12">
        <OnlineToggle
          isOnline={isOnline}
          onToggle={() => setIsOnline((prev) => !prev)}
        />

        {activeOrder ? (
          <ActiveOrderCard
            order={activeOrder}
            step={currentStep}
            onAdvance={advanceStep}
            formatVnd={formatVnd}
          />
        ) : isOnline ? (
          <RadarSearching />
        ) : null}

        <DriverMapSimulation />
      </ScrollView>

      <OfferAlertModal
        offer={offer}
        countdown={countdown}
        onAccept={acceptOffer}
        onReject={rejectOffer}
        formatVnd={formatVnd}
      />
    </SafeAreaView>
  );
}
