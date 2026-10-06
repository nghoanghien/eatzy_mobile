import React from "react";
import { View, Text, TouchableOpacity, Linking, Platform } from "react-native";
import { Dialog } from "@repo/ui";

export interface LocationPermissionDisclosureModalProps {
  visible: boolean;
  isBlocked?: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

/**
 * Prominent Disclosure Dialog for Background Location Permissions.
 * Required by Google Play & Apple App Store review policies prior to triggering system permission prompts.
 */
export const LocationPermissionDisclosureModal: React.FC<
  LocationPermissionDisclosureModalProps
> = ({ visible, isBlocked = false, onAccept, onDecline }) => {
  return (
    <Dialog
      visible={visible}
      onClose={onDecline}
      dismissible={false}
      maxWidth={380}
    >
      {/* Header Icon Badge */}
      <View className="w-14 h-14 rounded-2xl bg-lime-500/10 border border-lime-500/30 items-center justify-center mb-1 self-center">
        <Text className="text-2xl">📍</Text>
      </View>

      {/* Title */}
      <Text className="text-white text-xl font-black text-center mb-1 tracking-tight">
        {isBlocked
          ? "Cần Cấp Quyền Vị Trí Trong Cài Đặt"
          : "Chia Sẻ Vị Trí Chạy Nền"}
      </Text>

      {/* Subtitle / Prominent Disclosure Content */}
      <Text className="text-gray-300 text-xs text-center leading-relaxed mb-3">
        {isBlocked
          ? "Quyền vị trí chạy nền đang bị tắt trong cài đặt hệ thống. Vui lòng cho phép 'Luôn luôn' để nhận thông báo đơn hàng và chia sẻ lộ trình khi tắt màn hình."
          : "Eatzy Driver cần thu thập dữ liệu vị trí của bạn ngay cả khi ứng dụng bị đóng hoặc bạn chuyển sang ứng dụng khác (như Google Maps)."}
      </Text>

      {/* Bullet points explaining What, Why, When */}
      <View className="bg-dark/60 border border-dark-border/40 rounded-2xl p-3.5 mb-4 gap-2.5">
        <View className="flex-row items-start gap-2.5">
          <Text className="text-lime-400 text-xs font-bold mt-0.5">✓</Text>
          <Text className="text-gray-300 text-[11px] flex-1 leading-4">
            <Text className="text-white font-bold">Mục đích: </Text>
            Hỗ trợ khách hàng theo dõi đơn trực tiếp và hệ thống điều phối đơn hàng gần bạn nhất.
          </Text>
        </View>

        <View className="flex-row items-start gap-2.5">
          <Text className="text-lime-400 text-xs font-bold mt-0.5">✓</Text>
          <Text className="text-gray-300 text-[11px] flex-1 leading-4">
            <Text className="text-white font-bold">Chế độ nền: </Text>
            Liên tục ghi nhận tọa độ GPS khi bạn đang bật chế độ Online hoặc đang thực hiện chuyến giao.
          </Text>
        </View>

        <View className="flex-row items-start gap-2.5">
          <Text className="text-lime-400 text-xs font-bold mt-0.5">✓</Text>
          <Text className="text-gray-300 text-[11px] flex-1 leading-4">
            <Text className="text-white font-bold">Minh bạch: </Text>
            Dữ liệu vị trí không bao giờ được chia sẻ cho mục đích quảng cáo của bên thứ ba.
          </Text>
        </View>
      </View>

      {/* Action Buttons */}
      <View className="w-full gap-2">
        {isBlocked ? (
          <TouchableOpacity
            onPress={() => {
              if (Platform.OS === "ios") {
                Linking.openURL("app-settings:");
              } else {
                Linking.openSettings();
              }
            }}
            activeOpacity={0.8}
            className="w-full bg-lime-500 py-3.5 rounded-2xl items-center justify-center shadow-lg shadow-lime-500/20"
          >
            <Text className="text-black font-extrabold text-sm tracking-wide">
              Mở Cài Đặt Thiết Bị
            </Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            onPress={onAccept}
            activeOpacity={0.8}
            className="w-full bg-lime-500 py-3.5 rounded-2xl items-center justify-center shadow-lg shadow-lime-500/20"
          >
            <Text className="text-black font-extrabold text-sm tracking-wide">
              Tôi Hiểu & Đồng Ý
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          onPress={onDecline}
          activeOpacity={0.7}
          className="w-full py-2.5 items-center justify-center"
        >
          <Text className="text-gray-400 font-semibold text-xs">
            {isBlocked ? "Đóng" : "Để sau (Chỉ dùng khi mở app)"}
          </Text>
        </TouchableOpacity>
      </View>
    </Dialog>
  );
};

export default LocationPermissionDisclosureModal;
