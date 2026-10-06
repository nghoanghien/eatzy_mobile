import React from "react";
import { View, Text, Modal, TouchableOpacity, Linking, Platform } from "react-native";
import { cn } from "@repo/ui";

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
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
    >
      <View className="flex-1 bg-black/80 items-center justify-center p-5">
        <View className="w-full max-w-sm bg-dark-card border border-dark-border rounded-3xl p-6 shadow-2xl">
          {/* Header Icon Badge */}
          <View className="w-14 h-14 rounded-2xl bg-lime-500/10 border border-lime-500/30 items-center justify-center mb-4 self-center">
            <Text className="text-2xl">📍</Text>
          </View>

          {/* Title */}
          <Text className="text-white text-xl font-black text-center mb-2 tracking-tight">
            {isBlocked
              ? "Cần Cấp Quyền Vị Trí Trong Cài Đặt"
              : "Chia Sẻ Vị Trí Chạy Nền"}
          </Text>

          {/* Subtitle / Prominent Disclosure Content */}
          <Text className="text-gray-300 text-xs text-center leading-relaxed mb-4">
            {isBlocked
              ? "Quyền vị trí chạy nền đang bị tắt trong cài đặt hệ thống. Vui lòng cho phép 'Luôn luôn' để nhận thông báo đơn hàng và chia sẻ lộ trình khi tắt màn hình."
              : "Eatzy Driver cần thu thập dữ liệu vị trí của bạn ngay cả khi ứng dụng bị đóng hoặc bạn chuyển sang ứng dụng khác (như Google Maps)."}
          </Text>

          {/* Bullet points explaining What, Why, When */}
          <View className="bg-dark/60 border border-dark-border/40 rounded-2xl p-3.5 mb-5 space-y-2.5">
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
                Tiếp tục gửi vị trí khi bạn khóa màn hình hoặc mở bản đồ dẫn đường của bên thứ ba.
              </Text>
            </View>

            <View className="flex-row items-start gap-2.5">
              <Text className="text-lime-400 text-xs font-bold mt-0.5">✓</Text>
              <Text className="text-gray-300 text-[11px] flex-1 leading-4">
                <Text className="text-white font-bold">Dừng thu thập: </Text>
                Dịch vụ sẽ DỪNG NGAY LẬP TỨC khi bạn bấm "Nghỉ ngơi" (Ngoại tuyến) hoặc Đăng xuất.
              </Text>
            </View>
          </View>

          {/* Platform Note */}
          <Text className="text-gray-400 text-[10px] text-center mb-5 italic">
            {Platform.OS === "ios"
              ? "Chọn 'Luôn cho phép' trong hộp thoại hệ thống tiếp theo."
              : "Chọn 'Cho phép mọi lúc' (Allow all the time) để hệ thống hoạt động ổn định."}
          </Text>

          {/* Action Buttons */}
          <View className="space-y-2.5">
            {isBlocked ? (
              <TouchableOpacity
                onPress={() => Linking.openSettings()}
                activeOpacity={0.85}
                className="w-full py-3.5 bg-lime-500 rounded-2xl items-center justify-center shadow-lg shadow-lime-500/20"
              >
                <Text className="text-black font-extrabold text-sm">
                  Mở Cài Đặt Thiết Bị
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                onPress={onAccept}
                activeOpacity={0.85}
                className="w-full py-3.5 bg-lime-500 rounded-2xl items-center justify-center shadow-lg shadow-lime-500/20"
              >
                <Text className="text-black font-extrabold text-sm">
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
        </View>
      </View>
    </Modal>
  );
};
