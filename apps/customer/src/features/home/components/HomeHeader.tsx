import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";

export const HomeHeader: React.FC<{ user: any; onLogout: () => void }> = ({ user, onLogout }) => {
  const router = useRouter();

  return (
    <View className="flex-row items-center justify-between px-4 pt-3 pb-2">
      <View className="flex-row items-center gap-3">
        <View className="w-10 h-10 rounded-2xl bg-lime-500 items-center justify-center shadow-md shadow-lime-500/20">
          <Text className="text-black font-extrabold text-lg">E</Text>
        </View>
        <View>
          <Text className="text-gray-400 text-xs">Xin chào,</Text>
          <Text className="text-white text-base font-bold">{user?.name || "Thực khách Eatzy"}</Text>
        </View>
      </View>

      <TouchableOpacity
        onPress={() => {
          onLogout();
          router.replace("/(public)/login");
        }}
        className="bg-dark-card border border-dark-border px-3 py-1.5 rounded-full"
      >
        <Text className="text-gray-400 text-xs font-semibold">Đăng xuất</Text>
      </TouchableOpacity>
    </View>
  );
};

export default HomeHeader;
