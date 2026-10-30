import React, { useState } from "react";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import { notify } from "../providers/NotificationProvider";

/**
 * DEV-ONLY Toast Showcase Component
 * Use in development mode to preview, test and verify all toast variants,
 * haptic responses, deduplication, and sensitive data sanitization.
 */
export const ToastShowcase: React.FC = () => {
  const [lastAction, setLastAction] = useState<string>("Chưa kích hoạt toast");

  const handlePromiseTest = () => {
    setLastAction("Đang chạy Promise toast...");
    const sampleAsyncWork = new Promise<string>((resolve, reject) => {
      setTimeout(() => {
        if (Math.random() > 0.3) {
          resolve("Đã cập nhật trạng thái đơn thành công!");
        } else {
          reject(new Error("Lỗi đường truyền máy chủ!"));
        }
      }, 2000);
    });

    notify.promise(sampleAsyncWork, {
      loading: "Đang gửi yêu cầu xác nhận đơn hàng...",
      success: (data) => data,
      error: (err) => (err instanceof Error ? err.message : "Thao tác thất bại"),
    });
  };

  return (
    <ScrollView className="flex-1 bg-dark-bg p-4">
      <View className="mb-6">
        <Text className="text-lime-400 font-extrabold text-xl tracking-wide">
          🍞 Sonner Native Toast Showcase
        </Text>
        <Text className="text-gray-400 text-sm mt-1">
          Khu vực thử nghiệm các loại thông báo nổi NativeWind + Reanimated
        </Text>
      </View>

      <View className="bg-dark-card border border-dark-border rounded-2xl p-4 mb-4">
        <Text className="text-gray-400 text-xs font-semibold uppercase tracking-wider mb-2">
          Trạng thái kiểm thử
        </Text>
        <Text className="text-white text-sm font-medium">{lastAction}</Text>
      </View>

      <View className="gap-3">
        {/* 1. Success */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            notify.success("Đặt đơn thành công! Nhà hàng đang chuẩn bị món ăn.");
            setLastAction("Đã bắn: notify.success");
          }}
          className="bg-lime-500 py-3.5 px-4 rounded-xl items-center flex-row justify-center space-x-2"
        >
          <Text className="text-black font-bold text-base">🟢 Test Success Toast</Text>
        </TouchableOpacity>

        {/* 2. Error */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            notify.error("Không thể kết nối máy chủ. Vui lòng kiểm tra kết nối mạng.");
            setLastAction("Đã bắn: notify.error");
          }}
          className="bg-red-500/20 border border-red-500/40 py-3.5 px-4 rounded-xl items-center flex-row justify-center space-x-2"
        >
          <Text className="text-red-400 font-bold text-base">🔴 Test Error Toast</Text>
        </TouchableOpacity>

        {/* 3. Warning */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            notify.warning("Mã voucher giảm giá sắp hết lượt sử dụng trong hôm nay!");
            setLastAction("Đã bắn: notify.warning");
          }}
          className="bg-amber-500/20 border border-amber-500/40 py-3.5 px-4 rounded-xl items-center flex-row justify-center space-x-2"
        >
          <Text className="text-amber-400 font-bold text-base">🟡 Test Warning Toast</Text>
        </TouchableOpacity>

        {/* 4. Info */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            notify.info("Tài xế Nguyễn Văn A đang trên đường đến điểm lấy hàng.", {
              description: "Khoảng cách còn lại: 1.2km • 4 phút",
            });
            setLastAction("Đã bắn: notify.info (có description)");
          }}
          className="bg-blue-500/20 border border-blue-500/40 py-3.5 px-4 rounded-xl items-center flex-row justify-center space-x-2"
        >
          <Text className="text-blue-400 font-bold text-base">🔵 Test Info Toast</Text>
        </TouchableOpacity>

        {/* 5. Promise */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handlePromiseTest}
          className="bg-purple-500/20 border border-purple-500/40 py-3.5 px-4 rounded-xl items-center flex-row justify-center space-x-2"
        >
          <Text className="text-purple-400 font-bold text-base">⏳ Test Promise Toast (2s delay)</Text>
        </TouchableOpacity>

        {/* 6. Action Button */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            notify.info("Đã lưu địa chỉ vào danh bạ", {
              action: {
                label: "Hoàn tác",
                onClick: () => setLastAction("Người dùng bấm nút Hoàn tác trên toast!"),
              },
            });
            setLastAction("Đã bắn toast có Action Button");
          }}
          className="bg-dark-card border border-dark-border py-3.5 px-4 rounded-xl items-center flex-row justify-center"
        >
          <Text className="text-white font-semibold text-base">🔘 Toast có nút Action</Text>
        </TouchableOpacity>

        {/* 7. Deduplication Test */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            notify.error("Lỗi mạng lặp (Bấm liên tiếp 5 lần chỉ hiện 1 toast)");
            setLastAction("Đã bấm Deduplication Test (chỉ 1 toast xuất hiện trong 2 giây)");
          }}
          className="bg-dark-surface border border-lime-500/30 py-3.5 px-4 rounded-xl items-center flex-row justify-center"
        >
          <Text className="text-lime-300 font-semibold text-sm">
            ⚡ Thử nghiệm khử trùng (Bấm liên tục)
          </Text>
        </TouchableOpacity>

        {/* 8. Sensitive Data Sanitizer Test */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            notify.error(
              "Lỗi xác thực: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9. Thẻ 4111 2222 3333 4444 bị từ chối."
            );
            setLastAction("Đã test che dữ liệu nhạy cảm (Token/Thẻ sẽ bị ẩn sao)");
          }}
          className="bg-dark-surface border border-red-500/30 py-3.5 px-4 rounded-xl items-center flex-row justify-center"
        >
          <Text className="text-red-300 font-semibold text-sm">
            🛡️ Thử nghiệm che giấu dữ liệu nhạy cảm
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

export default ToastShowcase;
