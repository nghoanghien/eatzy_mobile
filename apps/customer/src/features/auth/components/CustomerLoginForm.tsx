import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { InputField, Button } from "@repo/ui";
import { useCustomerAuth } from "../hooks/useCustomerAuth";

export const CustomerLoginForm: React.FC = () => {
  const { email, setEmail, password, setPassword, error, isLoading, handleLogin } = useCustomerAuth();

  return (
    <View className="w-full max-w-sm self-center">
      <View className="items-center mb-8">
        <View className="w-16 h-16 rounded-3xl bg-lime-500 items-center justify-center mb-4 shadow-lg shadow-lime-500/30">
          <Text className="text-black font-extrabold text-3xl">E</Text>
        </View>
        <Text className="text-white text-3xl font-extrabold tracking-tight">Eatzy Customer</Text>
        <Text className="text-gray-400 text-sm mt-1 text-center">
          Khám phá tinh hoa ẩm thực đỉnh cao tại Việt Nam
        </Text>
      </View>

      <View className="bg-dark-card border border-dark-border p-6 rounded-3xl gap-1 shadow-2xl">
        <InputField
          label="Email hoặc Số điện thoại"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <InputField
          label="Mật khẩu"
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
          Đăng nhập
        </Button>

        <View className="flex-row justify-between items-center mt-4 pt-3 border-t border-dark-border/60">
          <TouchableOpacity>
            <Text className="text-lime-400 text-xs font-semibold">Quên mật khẩu?</Text>
          </TouchableOpacity>
          <TouchableOpacity>
            <Text className="text-gray-400 text-xs">Tạo tài khoản mới</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

export default CustomerLoginForm;
