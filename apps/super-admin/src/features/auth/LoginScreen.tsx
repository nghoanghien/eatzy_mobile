import React, { useRef } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { isMockModeEnabled } from "@repo/api";
import { AuthButton, AuthField, Scrim, useAuthForm, useIsTablet, webTiming } from "@repo/app-ui";
import { loginSchema } from "@repo/lib";
import { AlertCircle, DottedText, ImageWithFallback, Key, KeyboardAwareScreen, MotiView, Pressable } from "@repo/ui";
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
      {/* Only the pattern, as it lies behind the photos */}
      <View className="absolute inset-0">
        <ImageWithFallback placeholderMode="vertical" containerClassName="w-full h-full" />
        <Scrim to="b" from="rgba(0,0,0,0.2)" end="rgba(0,0,0,0)" />
        <Scrim to="t" from="rgba(0,0,0,0.7)" end="rgba(0,0,0,0)" />
      </View>
      <KeyboardAwareScreen safeBottom={false} bottomOffset={96}>
        <View
          className={`flex-1 ${isTablet ? "items-center justify-center" : "justify-end"}`}
          style={{ paddingTop: insets.top + (isTablet ? 24 : 160), paddingBottom: isTablet ? insets.bottom + 24 : 0 }}
        >
          <MotiView
            from={{ translateY: 640 }}
            animate={{ translateY: 0 }}
            transition={{ type: "spring", damping: 30, stiffness: 150 }}
            className={`bg-white px-8 pt-10 ${isTablet ? "rounded-[48px]" : "rounded-t-[48px]"}`}
            style={[styles.sheet, isTablet ? styles.window : { paddingBottom: insets.bottom + 32 }]}
          >
            <Text className="text-sm font-bold tracking-tight text-gray-400 opacity-60">
              Manage and monitor the whole system
            </Text>
            <Text className="mb-9 mt-9 text-5xl font-black leading-[56px] tracking-tighter text-gray-900">Log in</Text>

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

            <View className="gap-4">
              <AuthField
                size={64}
                icon={<Text className="text-sm font-extrabold text-gray-400">@</Text>}
                placeholder="admin e-mail address"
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
                placeholder="security password"
                secureTextEntry
                canReveal
                revealLabels={["Show password", "Hide password"]}
                autoComplete="current-password"
                returnKeyType="done"
                onSubmitEditing={submit}
                {...form.field("password")}
              />
            </View>
            <View className="gap-6 pt-9">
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
  sheet: { boxShadow: "0 -20px 60px rgba(0,0,0,0.15)" },
  window: { width: 480, paddingBottom: 32 },
});
