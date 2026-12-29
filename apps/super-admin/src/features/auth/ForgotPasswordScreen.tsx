import React from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { authApi } from "@repo/api";
import { ForgotPassword, useIsTablet } from "@repo/app-ui";
import { KeyboardAwareScreen, MotiView } from "@repo/ui";

export function ForgotPasswordScreen() {
  const insets = useSafeAreaInsets();
  const isTablet = useIsTablet();
  return (
    <View className="flex-1 bg-[#0B0C0E]">
      <KeyboardAwareScreen safeBottom={false} bottomOffset={96}>
        <View
          className={`flex-1 ${isTablet ? "items-center justify-center" : "justify-end"}`}
          style={{ paddingTop: insets.top + (isTablet ? 24 : 160), paddingBottom: isTablet ? insets.bottom + 24 : 0 }}
        >
          <MotiView
            from={{ translateY: 420 }}
            animate={{ translateY: 0 }}
            transition={{ type: "spring", damping: 30, stiffness: 150 }}
            className={`bg-white px-6 pt-8 ${isTablet ? "rounded-[40px]" : "rounded-t-[40px]"}`}
            style={isTablet ? styles.window : { paddingBottom: insets.bottom + 32 }}
          >
            <ForgotPassword api={authApi} slogan="For administrators" onLeave={() => router.replace("/login")} />
          </MotiView>
        </View>
      </KeyboardAwareScreen>
    </View>
  );
}

const styles = StyleSheet.create({ window: { width: 480, paddingBottom: 32 } });
