import React from "react";
import { View, Text } from "react-native";
import { router } from "expo-router";
import { RestaurantLoginForm } from "./RestaurantLoginForm";
import { useRestaurantAuth } from "../hooks/useRestaurantAuth";
import { useAuthDrawer } from "../context/AuthDrawerContext";

export interface RestaurantLoginDrawerProps {
  onNavigateForgotPassword?: () => void;
  onNavigatePartnerRegister?: () => void;
}

export const RestaurantLoginDrawer: React.FC<RestaurantLoginDrawerProps> = ({
  onNavigateForgotPassword,
}) => {
  const { animateExit } = useAuthDrawer();
  const { error: apiError, setError: setApiError, isLoading, handleLogin } =
    useRestaurantAuth();

  const handleForgotClick = () => {
    animateExit(() => {
      if (onNavigateForgotPassword) {
        onNavigateForgotPassword();
      } else {
        router.replace("/(public)/forgot-password");
      }
    });
  };

  return (
    <View className="w-full mt-3">
      {/* Drawer Header */}
      <View className="flex-row items-center justify-between mb-6">
        <Text className="text-gray-400 font-bold text-sm tracking-tight opacity-60">
          Manage with Eatzy, Cook easy!
        </Text>
      </View>

      {/* Drawer Title */}
      <View className="mb-6">
        <Text className="text-5xl font-black text-gray-900 tracking-tighter">
          Log in
        </Text>
      </View>

      {/* Embedded Form Component */}
      <RestaurantLoginForm
        onSubmit={async (email, password) => {
          await handleLogin(email, password, () => {
            animateExit(() => {
              router.replace("/orders");
            });
          });
        }}
        onForgotPassword={handleForgotClick}
        isLoading={isLoading}
        apiError={apiError}
        onClearApiError={() => setApiError(null)}
      />
    </View>
  );
};

export default RestaurantLoginDrawer;
