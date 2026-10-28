import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { InputField, Button } from "@repo/ui";
import { useDriverAuth } from "../hooks/useDriverAuth";

export const DriverLoginForm: React.FC = () => {
  const { email, setEmail, password, setPassword, error, isLoading, handleLogin } = useDriverAuth();

  return (
    <View className="w-full max-w-sm self-center">
      <View className="items-center mb-8">
        <View className="w-16 h-16 rounded-3xl bg-lime-500 items-center justify-center mb-4 shadow-lg shadow-lime-500/30">
          <Text className="text-2xl">🛵</Text>
        </View>
        <Text className="text-white text-3xl font-extrabold tracking-tight">Eatzy Driver</Text>
        <Text className="text-gray-400 text-sm mt-1 text-center">
          Đối tác giao vận công nghệ cao - Thu nhập bền vững
        </Text>
      </View>

      <View className="bg-dark-card border border-dark-border p-6 rounded-3xl gap-1 shadow-2xl">
        <InputField
          label="Mã tài xế / Số điện thoại"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
        />

        <InputField
          label="Mật khẩu bảo mật"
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
          Bắt đầu nhận chuyến
        </Button>

        <View className="flex-row justify-between items-center mt-4 pt-3 border-t border-dark-border/60">
          <TouchableOpacity>
            <Text className="text-lime-400 text-xs font-semibold">Hỗ trợ tài xế 24/7</Text>
          </TouchableOpacity>
          <TouchableOpacity>
            <Text className="text-gray-400 text-xs">Đăng ký làm đối tác</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

export default DriverLoginForm;
