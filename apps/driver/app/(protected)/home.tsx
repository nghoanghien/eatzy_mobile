import React, { useState } from "react";
import { View, ScrollView, Switch, Text, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ModernHeader } from "@repo/ui";
import { useRouter } from "expo-router";
import { useAuthStore, useDriverStore } from "@repo/store";
import {
  useKeepAwakeSetting,
  useHapticsSetting,
  useSoundSetting,
  useOfferAlert,
} from "@repo/hooks";
import {
  OnlineToggle,
  RadarSearching,
  LocationPermissionDisclosureModal,
  useDriverBackgroundLocation,
  mockLocationEmitter,
} from "../../src/features/online";
import { haptic } from "@repo/ui";
import { DriverMap } from "../../src/features/map";
import {
  ActiveOrderCard,
  OfferAlertModal,
  useDriverOrders,
} from "../../src/features/orders";

export default function DriverHomeRoute() {
  const router = useRouter();
  const { logout, user } = useAuthStore();
  const { isOnline, toggleOnline } = useDriverStore();
  const { keepAwakeWhenOnline, setKeepAwakeWhenOnline } = useKeepAwakeSetting();
  const { hapticsEnabled, setHapticsEnabled } = useHapticsSetting();
  const { soundEnabled, setSoundEnabled } = useSoundSetting();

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

  const [isSimulatingGps, setIsSimulatingGps] = useState(false);

  const handleToggleMockGps = () => {
    if (mockLocationEmitter.isRunning()) {
      mockLocationEmitter.stop();
      setIsSimulatingGps(false);
    } else {
      mockLocationEmitter.start(5000);
      setIsSimulatingGps(true);
    }
  };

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

        {/* Cài đặt giữ màn hình sáng khi Online / Tiết kiệm pin */}
        <View className="mx-4 my-2 px-4 py-2.5 bg-dark-card/60 border border-dark-border/50 rounded-2xl flex-row items-center justify-between">
          <View className="flex-1 mr-3">
            <Text className="text-white font-bold text-xs">
              Giữ màn hình luôn sáng khi Online
            </Text>
            <Text className="text-gray-400 text-[10px] mt-0.5">
              {keepAwakeWhenOnline
                ? "Màn hình sẽ luôn bật khi trực tuyến để bạn không lỡ đơn mới"
                : "Đang tắt (tiết kiệm pin, thiết bị sẽ tự tắt màn hình)"}
            </Text>
          </View>
          <Switch
            value={keepAwakeWhenOnline}
            onValueChange={setKeepAwakeWhenOnline}
            trackColor={{ false: "#27272A", true: "#84CC16" }}
            thumbColor={keepAwakeWhenOnline ? "#FFFFFF" : "#A1A1AA"}
          />
        </View>

        {/* Cài đặt Rung phản hồi (Haptic Feedback) */}
        <View className="mx-4 my-2 px-4 py-2.5 bg-dark-card/60 border border-dark-border/50 rounded-2xl flex-row items-center justify-between">
          <View className="flex-1 mr-3">
            <Text className="text-white font-bold text-xs">
              Rung phản hồi (Haptic Feedback)
            </Text>
            <Text className="text-gray-400 text-[10px] mt-0.5">
              {hapticsEnabled
                ? "Rung nhẹ khi quẹt xác nhận đơn, nhận cuốc và đổi trạng thái"
                : "Đang tắt (thiết bị sẽ không rung khi tương tác)"}
            </Text>
          </View>
          <Switch
            value={hapticsEnabled}
            onValueChange={(val) => {
              setHapticsEnabled(val);
              if (val) haptic.medium();
            }}
            trackColor={{ false: "#27272A", true: "#84CC16" }}
            thumbColor={hapticsEnabled ? "#FFFFFF" : "#A1A1AA"}
          />
        </View>

        {/* Tùy chọn âm báo chuyến xe */}
        <View className="mx-4 my-1.5 px-4 py-2 bg-dark-card/60 border border-dark-border/50 rounded-2xl flex-row items-center justify-between">
          <View className="flex-1 mr-3">
            <Text className="text-white font-bold text-xs">
              Âm báo chuyến xe (Sound Alert)
            </Text>
            <Text className="text-gray-400 text-[10px] mt-0.5">
              {soundEnabled
                ? "Chuông báo khi có offer đơn hàng mới (kể cả khi gạt im lặng trên iPhone)"
                : "Đang tắt (tài xế sẽ không có chuông kêu khi có offer mới)"}
            </Text>
          </View>
          <Switch
            value={soundEnabled}
            onValueChange={(val) => {
              setSoundEnabled(val);
              if (val) haptic.medium();
            }}
            trackColor={{ false: "#27272A", true: "#84CC16" }}
            thumbColor={soundEnabled ? "#FFFFFF" : "#A1A1AA"}
          />
        </View>

        {/* DEV ONLY: Bộ giả lập GPS di chuyển theo tuyến TP.HCM để test nền */}
        {__DEV__ && (
          <View className="mx-4 mb-2 px-4 py-2 bg-dark-card/40 border border-dark-border/40 rounded-2xl flex-row items-center justify-between">
            <View className="flex-1 mr-2">
              <Text className="text-gray-300 text-[11px] font-bold">
                🧪 Dev Mock GPS Emitter
              </Text>
              <Text className="text-gray-500 text-[9px] mt-0.5">
                Phát tọa độ giả lập Q.1 → Bình Thạnh mỗi 5 giây
              </Text>
            </View>
            <TouchableOpacity
              onPress={handleToggleMockGps}
              className={`px-3 py-1.5 rounded-full border ${
                isSimulatingGps
                  ? "bg-rose-500/20 border-rose-500/40"
                  : "bg-lime-500/20 border-lime-500/40"
              }`}
            >
              <Text
                className={`text-[10px] font-black ${
                  isSimulatingGps ? "text-rose-400" : "text-lime-400"
                }`}
              >
                {isSimulatingGps ? "Dừng giả lập" : "Bật giả lập GPS"}
              </Text>
            </TouchableOpacity>
          </View>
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
