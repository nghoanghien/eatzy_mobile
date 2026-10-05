import React from "react";
import { View, Text } from "react-native";
import { InputField, Button } from "@repo/ui";
import { useSuperAdminAuth } from "../hooks/useSuperAdminAuth";

export const SuperAdminLoginForm: React.FC = () => {
  const { email, setEmail, password, setPassword, error, isLoading, handleLogin } = useSuperAdminAuth();

  return (
    <View className="w-full max-w-sm self-center">
      <View className="items-center mb-8">
        <View className="w-16 h-16 rounded-3xl bg-lime-500 items-center justify-center mb-4 shadow-lg shadow-lime-500/30">
          <Text className="text-2xl">🛡️</Text>
        </View>
        <Text className="text-white text-3xl font-extrabold tracking-tight">Eatzy HQ</Text>
        <Text className="text-gray-400 text-sm mt-1 text-center">
          Hệ thống Quản trị Trung tâm Toàn diện
        </Text>
      </View>

      <View className="bg-dark-card border border-dark-border p-6 rounded-3xl gap-1 shadow-2xl">
        <InputField
          label="Tài khoản Quản trị viên"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
        />

        <InputField
          label="Mật khẩu bảo mật hệ thống"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        {error ? <Text className="text-red-400 text-xs mb-3">{error}</Text> : null}

        <Button
          variant="primary"
          size="lg"
          isLoading={isLoading}
          onPress={handleLogin}
          className="mt-2"
        >
          Truy cập Dashboard
        </Button>

        <View className="flex-row justify-center items-center mt-4 pt-3 border-t border-dark-border/60">
          <Text className="text-gray-500 text-xs">Bảo mật 2FA và mã hóa đa tầng Eatzy</Text>
        </View>
      </View>
    </View>
  );
};

export default SuperAdminLoginForm;
