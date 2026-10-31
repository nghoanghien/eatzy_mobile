import React, { useCallback, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Pressable,
  BackHandler,
} from "react-native";
import { router } from "expo-router";
import {
  ChevronRight,
  ArrowLeft,
  Sparkles,
  Store,
  Phone,
  Mail,
  Clock,
} from "@repo/ui";
import { useAuthDrawer } from "../context/AuthDrawerContext";

export interface RestaurantRegisterDrawerProps {
  onBackToLogin?: () => void;
}

export const RestaurantRegisterDrawer: React.FC<RestaurantRegisterDrawerProps> = ({
  onBackToLogin,
}) => {
  const { animateExit } = useAuthDrawer();

  const handleBackToLogin = useCallback(() => {
    animateExit(() => {
      if (onBackToLogin) {
        onBackToLogin();
      } else {
        router.replace("/(public)/login");
      }
    });
  }, [animateExit, onBackToLogin]);

  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        handleBackToLogin();
        return true;
      }
    );
    return () => backHandler.remove();
  }, [handleBackToLogin]);

  return (
    <View>
      {/* Drawer Header: Slogan on left, Sign in button on right */}
      <View className="flex-row items-center justify-between mb-4">
        <Text className="text-gray-400 font-bold text-xs tracking-tight opacity-70">
          Eatzy Merchant, serve easy!
        </Text>
        <TouchableOpacity
          focusable={false}
          activeOpacity={0.6}
          onPressIn={handleBackToLogin}
          onPress={handleBackToLogin}
          hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}
          pressRetentionOffset={{ top: 40, bottom: 40, left: 40, right: 40 }}
          className="flex-row items-center gap-0.5 min-h-[44px] px-1 justify-center"
        >
          <Text className="text-gray-900 font-black text-base tracking-tighter">
            Sign in
          </Text>
          <ChevronRight size={18} color="#111827" strokeWidth={2.7} />
        </TouchableOpacity>
      </View>

      {/* Drawer Title */}
      <View className="mb-4">
        <Text className="text-5xl font-black text-gray-900 tracking-tighter">
          Join us
        </Text>
        <Text className="text-gray-400 font-medium text-sm italic mt-0.5">
          Cổng đăng ký đối tác quán ăn Eatzy Merchant
        </Text>
      </View>

      {/* Under Development Announcement Card */}
      <View className="bg-orange-50/80 border border-orange-200/70 rounded-3xl p-5 mb-4 shadow-sm">
        {/* Development Badge */}
        <View className="flex-row items-center gap-1.5 bg-orange-100 self-start px-3 py-1 rounded-full mb-3">
          <Sparkles size={13} color="#EA580C" strokeWidth={2.5} />
          <Text className="text-orange-700 font-black text-[11px] uppercase tracking-wider">
            Đang phát triển
          </Text>
        </View>

        {/* Feature Highlights */}
        <View className="flex-row items-center gap-3 mb-2.5">
          <View className="w-12 h-12 rounded-2xl bg-orange-500/10 items-center justify-center">
            <Store size={24} color="#EA580C" strokeWidth={2.4} />
          </View>
          <View className="flex-1">
            <Text className="text-gray-900 font-extrabold text-base tracking-tight">
              Đăng ký mở quán trực tuyến sắp ra mắt
            </Text>
            <Text className="text-gray-500 text-xs font-medium">
              Hệ thống tạo menu và duyệt gian hàng tự động
            </Text>
          </View>
        </View>

        <Text className="text-gray-600 text-[13px] leading-5 mb-4">
          Tính năng đăng ký mở quán trên ứng dụng đang trong quá trình phát triển để mang lại trải nghiệm tốt nhất. Quý đối tác vui lòng liên hệ bộ phận phát triển thị trường để được hỗ trợ mở quán:
        </Text>

        {/* Contact Info Box */}
        <View className="bg-white/90 rounded-2xl p-3 border border-orange-100 gap-2.5">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Phone size={14} color="#4B5563" />
              <Text className="text-xs text-gray-500 font-medium">Hotline đối tác:</Text>
            </View>
            <Text className="text-xs font-black text-gray-900">1900 6868 (Phím 1)</Text>
          </View>

          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Mail size={14} color="#4B5563" />
              <Text className="text-xs text-gray-500 font-medium">Email đối tác:</Text>
            </View>
            <Text className="text-xs font-black text-gray-900">nhahang@eatzy.vn</Text>
          </View>

          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Clock size={14} color="#4B5563" />
              <Text className="text-xs text-gray-500 font-medium">Thời gian hỗ trợ:</Text>
            </View>
            <Text className="text-xs font-bold text-gray-700">08:00 - 21:00 (Hàng ngày)</Text>
          </View>
        </View>
      </View>

      {/* Action Button: Return to Login */}
      <Pressable
        focusable={false}
        onPress={handleBackToLogin}
        style={({ pressed }) => [
          {
            opacity: pressed ? 0.85 : 1,
            transform: [{ scale: pressed ? 0.98 : 1 }],
          },
        ]}
        className="w-full h-[56px] rounded-full bg-black items-center justify-center flex-row gap-2 mt-1"
      >
        <ArrowLeft size={18} color="#FFFFFF" strokeWidth={2.5} />
        <Text className="text-white text-base font-black tracking-tight">
          Quay lại đăng nhập
        </Text>
      </Pressable>
    </View>
  );
};

export default RestaurantRegisterDrawer;
