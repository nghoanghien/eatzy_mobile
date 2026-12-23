import React, { useCallback, useEffect } from "react";
import { BackHandler, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { useAuthDrawer } from "../context/AuthDrawerContext";

export function RestaurantRecoveryNotice({
  onBackToLogin,
}: {
  onBackToLogin?: () => void;
}) {
  const { animateExit } = useAuthDrawer();
  const back = useCallback(
    () =>
      animateExit(() => {
        if (onBackToLogin) onBackToLogin();
        else router.replace("/(public)/login");
      }),
    [animateExit, onBackToLogin],
  );
  useEffect(() => {
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      back();
      return true;
    });
    return () => listener.remove();
  }, [back]);
  return (
    <View className="gap-5 pb-6">
      <Text className="text-4xl font-black text-gray-900">
        Khôi phục tài khoản
      </Text>
      <Text className="text-base text-gray-600">
        Khôi phục mật khẩu đối tác chưa được hỗ trợ trên ứng dụng. Vui lòng liên
        hệ đơn vị quản lý tài khoản để được hỗ trợ.
      </Text>
      <Pressable
        onPress={back}
        className="bg-black p-4 rounded-full items-center"
      >
        <Text className="text-white font-bold">Quay lại đăng nhập</Text>
      </Pressable>
    </View>
  );
}
