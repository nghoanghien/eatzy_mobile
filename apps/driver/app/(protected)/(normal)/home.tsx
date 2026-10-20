import React from "react";
import { View, ScrollView, Text, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ModernHeader } from "@repo/ui";
import { useRouter } from "expo-router";
import { useAuthStore, useDriverStore } from "@repo/store";
import { useOfferAlert } from "@repo/hooks";
import {
  OnlineToggle,
  RadarSearching,
  LocationPermissionDisclosureModal,
  useDriverBackgroundLocation,
} from "@/features/online";
import { DriverMap } from "@/features/map";
import {
  ActiveOrderCard,
  OfferAlertModal,
  useDriverOrders,
} from "@/features/orders";

export default function DriverHomePage() {
  const router = useRouter();
  const { logout, user } = useAuthStore();
  const { isOnline, toggleOnline } = useDriverStore();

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

  // Trigger sound alarm for incoming driver offers until accepted, rejected, or expired
  useOfferAlert(offer, countdown);

  const {
    permissionState,
    showDisclosureModal,
    requestFullPermissions,
    handleAcceptDisclosure,
    handleDeclineDisclosure,
  } = useDriverBackgroundLocation(Boolean(activeOrder));

  return (
    <SafeAreaView className="flex-1 bg-dark pt-16" edges={["top"]}>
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

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 128 }}>
        <OnlineToggle
          isOnline={isOnline}
          onToggle={toggleOnline}
        />

        {/* Cảnh báo khi chỉ có quyền Foreground (vị trí không chạy nền được) */}
        {isOnline && permissionState === "foreground_only" && (
          <TouchableOpacity
            onPress={() => requestFullPermissions()}
            activeOpacity={0.85}
            className="mx-4 mt-2 p-3 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex-row items-center justify-between"
          >
            <View className="flex-1 mr-2">
              <Text className="text-amber-400 font-bold text-xs">
                ⚠️ Chưa cấp quyền vị trí nền
              </Text>
              <Text className="text-gray-300 text-[10px] mt-0.5">
                Vị trí sẽ không cập nhật khi bạn khóa màn hình hoặc mở Google Maps. Chạm để cấp quyền "Luôn cho phép".
              </Text>
            </View>
            <View className="px-2.5 py-1 bg-amber-500/20 rounded-full">
              <Text className="text-amber-300 text-[10px] font-extrabold">Cấp quyền</Text>
            </View>
          </TouchableOpacity>
        )}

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

        <DriverMap activeOrder={activeOrder} currentStep={currentStep} />
      </ScrollView>

      <OfferAlertModal
        offer={offer}
        countdown={countdown}
        onAccept={acceptOffer}
        onReject={rejectOffer}
        formatVnd={formatVnd}
      />

      <LocationPermissionDisclosureModal
        visible={showDisclosureModal}
        isBlocked={permissionState === "blocked"}
        onAccept={handleAcceptDisclosure}
        onDecline={handleDeclineDisclosure}
      />
    </SafeAreaView>
  );
}
