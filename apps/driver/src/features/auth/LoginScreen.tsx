import React, { useRef } from "react";
import { Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { isMockModeEnabled } from "@repo/api";
import { AuthButton, AuthField, AuthSheetHeader, sileo, useAuthForm, webTiming } from "@repo/app-ui";
import { loginSchema } from "@repo/lib";
import { AlertCircle, ChevronRight, DottedText, Key, MotiView, Pressable } from "@repo/ui";
import { AuthHero } from "./AuthHero";
import { useLogin } from "./session";

export const SLOGAN = "Drive with Eatzy, earn easy!";
const WRONG: Record<string, string> = {
  email: "Enter a valid email address",
  password: "The password has at least 6 characters",
};

const getIssues = (values: { email: string; password: string }) =>
  loginSchema
    .safeParse({ ...values, email: values.email.trim() })
    .error?.issues.map(({ path, message }) => ({ path, message: WRONG[String(path[0])] ?? message }));

/** Opens the sample data. */
const SAMPLE = { email: "driver@eatzy.vn", password: "eatzy123" };

/** The server has no way yet to apply or to get a new password: only the sample data goes through these steps. */
const openSteps = (page: "/register" | "/forgot-password", instead: string) => {
  if (isMockModeEnabled()) router.push(page);
  else sileo.info({ title: "Not in the app yet", description: instead });
};

export function LoginScreen() {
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
    <AuthHero>
      <AuthSheetHeader
        slogan={SLOGAN}
        action="Join us"
        onAction={() => openSteps("/register", "Call driver support on 1900 1234 to apply.")}
        className=""
      />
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
      </View>
      <Pressable
        onPress={() => openSteps("/forgot-password", "Call driver support on 1900 1234 to get a new password.")}
        hitSlop={12}
        accessibilityRole="button"
        className="mt-3 flex-row items-center gap-1 self-end px-4 active:opacity-60"
      >
        <Text className="text-[11px] font-bold uppercase tracking-widest text-gray-400">Forgot password?</Text>
        <ChevronRight size={12} color="#9CA3AF" strokeWidth={3} />
      </Pressable>

      <View className="gap-6 pt-9">
        <AuthButton
          label="Start Driving"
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
            <DottedText className="text-xs font-bold text-gray-400">Use the sample account</DottedText>
          </Pressable>
        ) : null}
      </View>
    </AuthHero>
  );
}
