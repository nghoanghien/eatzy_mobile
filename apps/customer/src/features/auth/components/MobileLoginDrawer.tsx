import React, { useRef } from "react";
import { Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { DottedText, ChevronRight, Key, MotiView, Pressable } from "@repo/ui";
import { isMockModeEnabled } from "@repo/api";
import { loginSchema } from "@repo/lib";
import { sileo, useAuthForm, AuthButton, AuthField, AuthSheetHeader } from "@repo/app-ui";
import { DEMO_CREDENTIALS } from "../constants/authConstants";
import { useAuthDrawer } from "../context/AuthDrawerContext";
import { useCustomerAuth } from "../hooks/useCustomerAuth";

const getIssues = (values: { email: string; password: string }) =>
  loginSchema.safeParse({ ...values, email: values.email.trim() }).error?.issues;

export function MobileLoginDrawer() {
  const { animateExit } = useAuthDrawer();
  const { error: apiError, isLoading, handleLogin } = useCustomerAuth();
  const form = useAuthForm({ email: "", password: "" }, getIssues);
  const passwordRef = useRef<TextInput>(null);

  const submit = () => {
    if (!form.isValid || isLoading) return;
    void handleLogin(form.values.email, form.values.password, () => animateExit(() => router.replace("/home")));
  };

  const recover = () => {
    if (isMockModeEnabled()) return animateExit(() => router.replace("/(public)/forgot-password"));
    sileo.info({ title: "Chưa có trong ứng dụng", description: "Gọi tổng đài Eatzy để được cấp lại mật khẩu." });
  };

  const fillSample = () => {
    form.setValue("email", DEMO_CREDENTIALS.customer.email);
    form.setValue("password", DEMO_CREDENTIALS.customer.password);
    sileo.info({ title: "Đã điền tài khoản mẫu", description: DEMO_CREDENTIALS.customer.email });
  };

  return (
    <View>
      <AuthSheetHeader
        action="Sign up"
        onAction={() => animateExit(() => router.replace("/(public)/register"))}
        className="mb-12"
      />
      <Text className="text-5xl leading-[48px] font-black text-gray-900 tracking-tighter mb-10">Log in</Text>

      {apiError ? (
        <MotiView
          from={{ opacity: 0, translateY: -8 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: "timing", duration: 150 }}
          className="mb-6 p-4 bg-red-50 border border-red-100/50 rounded-[24px] flex-row items-center gap-3"
        >
          <View className="w-7 h-7 rounded-full bg-red-100 items-center justify-center">
            <Text className="text-red-500 font-black text-xs">!</Text>
          </View>
          <Text className="flex-1 font-bold text-sm leading-[17.5px] text-red-600">{apiError}</Text>
        </MotiView>
      ) : null}

      <View className="gap-3">
        <AuthField
          size={64}
          icon={<Text className="font-extrabold text-sm text-gray-400">@</Text>}
          placeholder="e-mail address"
          keyboardType="email-address"
          autoComplete="email"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
          {...form.field("email")}
        />
        <AuthField
          size={64}
          inputRef={passwordRef}
          icon={<Key size={16} color="#9CA3AF" strokeWidth={3} />}
          placeholder="password"
          secureTextEntry
          canReveal
          autoComplete="current-password"
          returnKeyType="done"
          onSubmitEditing={submit}
          {...form.field("password")}
        />
        <Pressable
          onPress={recover}
          hitSlop={14}
          accessibilityRole="button"
          className="self-end mr-4 flex-row items-center gap-1 active:opacity-60"
        >
          <Text className="text-[11px] leading-[16.5px] font-bold text-gray-400 uppercase tracking-widest">
            Forgot password
          </Text>
          <ChevronRight size={12} color="#9CA3AF" strokeWidth={3} />
        </Pressable>
      </View>

      <View className="pt-9 gap-8">
        <Text className="text-[10px] leading-[16.25px] text-gray-300 font-medium ml-2">
          Eatzy ensures your privacy and personal data remains protected by advanced encryption systems.
        </Text>
        <View className="gap-6">
          <AuthButton
            label="Continue to Explore"
            loadingLabel="Authenticating..."
            isLoading={isLoading}
            disabled={!form.isValid}
            onPress={submit}
          />
          {isMockModeEnabled() ? (
            <Pressable
              onPress={fillSample}
              hitSlop={14}
              accessibilityRole="button"
              className="self-center active:opacity-60"
            >
              <DottedText className="text-[11px] leading-[16.5px] font-bold text-gray-400">
                Click here for more info.
              </DottedText>
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}
