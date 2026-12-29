import React, { useRef } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { isMockModeEnabled } from "@repo/api";
import { AuthButton, AuthField, useAuthForm, useIsTablet, webTiming } from "@repo/app-ui";
import { loginSchema } from "@repo/lib";
import {
  AlertCircle,
  ChevronRight,
  DottedText,
  Key,
  KeyboardAwareScreen,
  MotiView,
  Pressable,
  Shield,
  ShieldCheck,
} from "@repo/ui";
import { useLogin } from "./session";

const WRONG: Record<string, string> = {
  email: "Enter a valid email address",
  password: "The password has at least 6 characters",
};

const getIssues = (values: { email: string; password: string }) =>
  loginSchema
    .safeParse({ ...values, email: values.email.trim() })
    .error?.issues.map(({ path, message }) => ({ path, message: WRONG[String(path[0])] ?? message }));

/** Any address with "admin" in it opens the sample data. */
const SAMPLE = { email: "superadmin@eatzy.vn", password: "eatzy123" };

export function LoginScreen() {
  const insets = useSafeAreaInsets();
  const isTablet = useIsTablet();
  const { login, isLoading, error } = useLogin();
  const form = useAuthForm({ email: "", password: "" }, getIssues);
  const passwordRef = useRef<TextInput>(null);

  const submit = () => {
    if (form.isValid && !isLoading) login(form.values);
  };
  const fillSample = () => {
    form.setValue("email", SAMPLE.email);
    form.setValue("password", SAMPLE.password);
  };

  return (
    <View className="flex-1 bg-[#0B0C0E]">
      <KeyboardAwareScreen safeBottom={false} bottomOffset={96}>
        <View
          className={`flex-1 ${isTablet ? "items-center justify-center" : "justify-between"}`}
          style={{ paddingTop: insets.top + 32, paddingBottom: isTablet ? insets.bottom + 32 : 0 }}
        >
          <MotiView
            from={{ opacity: 0, translateY: 20 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={webTiming(600)}
            className="items-center px-8"
          >
            <View className="w-24 h-24 rounded-[32px] bg-lime-400 items-center justify-center" style={styles.badge}>
              <Shield size={48} color="#0B0C0E" strokeWidth={2.2} />
            </View>
            <Text className="mt-6 text-5xl leading-[60px] font-anton font-bold uppercase text-white tracking-tight">
              Eatzy Admin
            </Text>
            <Text className="mt-1 text-center text-sm font-medium text-white/50">
              Manage and monitor the whole system
            </Text>
            <View className="mt-5 mb-8 flex-row items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2">
              <ShieldCheck size={14} color="#A3E635" />
              <Text className="text-[11px] font-bold text-white/60">Every action is recorded</Text>
            </View>
          </MotiView>

          <MotiView
            from={{ translateY: 420 }}
            animate={{ translateY: 0 }}
            transition={{ type: "spring", damping: 30, stiffness: 150 }}
            className={`bg-white px-6 pt-8 ${isTablet ? "rounded-[40px]" : "rounded-t-[40px]"}`}
            style={isTablet ? styles.window : { paddingBottom: insets.bottom + 32 }}
          >
            <Text className="text-[11px] font-bold uppercase tracking-widest text-gray-400">For administrators</Text>
            <Text className="mt-1 mb-6 text-4xl leading-[48px] font-black tracking-tighter text-gray-900">Log In</Text>

            {error ? (
              <MotiView
                from={{ opacity: 0, translateY: -8 }}
                animate={{ opacity: 1, translateY: 0 }}
                transition={webTiming(200)}
                className="mb-6 flex-row items-center gap-3 rounded-[24px] bg-red-50 p-4"
              >
                <AlertCircle size={20} color="#EF4444" />
                <Text className="flex-1 text-sm font-bold text-red-600">{error}</Text>
              </MotiView>
            ) : null}

            <View className="gap-3">
              <AuthField
                size={64}
                icon={<Text className="text-sm font-extrabold text-gray-400">@</Text>}
                placeholder="Admin email"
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
                placeholder="Password"
                secureTextEntry
                canReveal
                revealLabels={["Show password", "Hide password"]}
                autoComplete="current-password"
                returnKeyType="done"
                onSubmitEditing={submit}
                {...form.field("password")}
              />
            </View>
            <Pressable
              onPress={() => router.push("/forgot-password")}
              hitSlop={12}
              accessibilityRole="button"
              className="mt-3 flex-row items-center gap-1 self-end px-4 active:opacity-60"
            >
              <Text className="text-[11px] font-bold uppercase tracking-widest text-gray-400">Forgot password</Text>
              <ChevronRight size={12} color="#9CA3AF" strokeWidth={3} />
            </Pressable>
            <View className="gap-6 pt-7">
              <AuthButton
                label="Open admin"
                loadingLabel="Signing in..."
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
                  <DottedText className="text-xs font-bold text-gray-400">Use the sample account</DottedText>
                </Pressable>
              ) : null}
            </View>
          </MotiView>
        </View>
      </KeyboardAwareScreen>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { boxShadow: "0 20px 60px rgba(163,230,53,0.35)" },
  window: { width: 480, paddingBottom: 32 },
});
