import React from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { authApi } from "@repo/api";
import { ForgotPassword } from "@repo/app-ui";
import { KeyboardAwareScreen, MotiView } from "@repo/ui";

export function ForgotPasswordScreen() {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-[#0B0C0E]">
      <KeyboardAwareScreen safeBottom={false} bottomOffset={96}>
        <View className="flex-1 justify-end" style={{ paddingTop: insets.top + 160 }}>
          <MotiView
            from={{ translateY: 420 }}
            animate={{ translateY: 0 }}
            transition={{ type: "spring", damping: 30, stiffness: 150 }}
            className="rounded-t-[40px] bg-white px-6 pt-8"
            style={{ paddingBottom: insets.bottom + 32 }}
          >
            <ForgotPassword api={authApi} slogan="For administrators" onLeave={() => router.replace("/login")} />
          </MotiView>
        </View>
      </KeyboardAwareScreen>
    </View>
  );
}
