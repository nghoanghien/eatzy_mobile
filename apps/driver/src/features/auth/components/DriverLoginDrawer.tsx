import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { router } from "expo-router";
import { ChevronRight } from "@repo/ui";
import { DriverLoginForm } from "./DriverLoginForm";
import { useDriverAuth } from "../hooks/useDriverAuth";
import { useAuthDrawer } from "../context/AuthDrawerContext";

export interface DriverLoginDrawerProps {
  onNavigateForgotPassword?: () => void;
  onNavigatePartnerRegister?: () => void;
}

export const DriverLoginDrawer: React.FC<DriverLoginDrawerProps> = ({
  onNavigateForgotPassword,
  onNavigatePartnerRegister,
}) => {
  const { animateExit } = useAuthDrawer();
  const { error: apiError, setError: setApiError, isLoading, handleLogin } =
    useDriverAuth();

  const handleRegisterClick = () => {
    animateExit(() => {
      if (onNavigatePartnerRegister) {
        onNavigatePartnerRegister();
      } else {
        router.replace("/(public)/register");
      }
    });
  };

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
    <View>
      {/* Drawer Header: Slogan on left, Partner registration link on right */}
      <View className="flex-row items-center justify-between mb-4">
        <Text className="text-gray-400 font-bold text-xs tracking-tight opacity-70">
          Eatzy Driver, deliver easy!
        </Text>
        <TouchableOpacity
          focusable={false}
          activeOpacity={0.6}
          onPressIn={handleRegisterClick}
          onPress={handleRegisterClick}
          hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}
          pressRetentionOffset={{ top: 40, bottom: 40, left: 40, right: 40 }}
          className="flex-row items-center gap-0.5 min-h-[44px] px-1 justify-center"
        >
          <Text className="text-gray-900 font-black text-base tracking-tighter">
            Đăng ký đối tác
          </Text>
          <ChevronRight size={18} color="#111827" strokeWidth={2.7} />
        </TouchableOpacity>
      </View>

      {/* Drawer Title */}
      <View className="mb-4">
        <Text className="text-5xl font-black text-gray-900 tracking-tighter">
          Log in
        </Text>
      </View>

      {/* Embedded Form Component */}
      <DriverLoginForm
        onSubmit={async (email, password) => {
          await handleLogin(email, password, () => {
            animateExit(() => {
              router.replace("/(protected)/home");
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

export default DriverLoginDrawer;
