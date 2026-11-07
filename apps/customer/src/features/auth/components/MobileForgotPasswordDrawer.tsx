import React, { useRef } from "react";
import { Text, TextInput, View } from "react-native";
import { Key } from "@repo/ui";
import { z } from "@repo/lib";
import { useAuthForm } from "../hooks/useAuthForm";
import { useEmailCodeSteps } from "../hooks/useEmailCodeSteps";
import { AuthButton, AuthField, AuthSheetHeader, AuthStep, OtpField, StepHeading } from "./AuthParts";
import { AuthSuccess } from "./AuthSuccess";

const resetPasswordSchema = z
  .object({
    password: z.string().min(8, "Mật khẩu phải có ít nhất 8 ký tự"),
    confirmPassword: z.string().min(8, "Vui lòng xác nhận mật khẩu"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Mật khẩu xác nhận không khớp",
    path: ["confirmPassword"],
  });

const EMPTY = { password: "", confirmPassword: "" };
const KEY_ICON = <Key size={16} color="#9CA3AF" strokeWidth={3} />;
const getIssues = (values: typeof EMPTY) => resetPasswordSchema.safeParse(values).error?.issues;

export function MobileForgotPasswordDrawer() {
  const flow = useEmailCodeSteps();
  const form = useAuthForm(EMPTY, getIssues);
  const confirmRef = useRef<TextInput>(null);

  const submitPassword = () => {
    if (form.isValid) void flow.finish();
  };

  return (
    <View>
      <AuthSheetHeader action={flow.step === "success" ? undefined : "Log in"} onAction={flow.backToLogin} />

      {flow.step === "email" && (
        <AuthStep key="email">
          <StepHeading title="Lost Key?" subtitle="Enter your email to receive a code." />
          <View className="pb-4 gap-8">
            <AuthField
              icon={<Text className="font-extrabold text-sm text-gray-400">@</Text>}
              placeholder="e-mail address"
              keyboardType="email-address"
              autoComplete="email"
              returnKeyType="done"
              onSubmitEditing={flow.sendCode}
              {...flow.emailForm.field("email")}
            />
            <AuthButton
              label="Send Code"
              loadingLabel="Sending Code..."
              isLoading={flow.isLoading}
              disabled={!flow.emailForm.isValid}
              onPress={flow.sendCode}
            />
          </View>
        </AuthStep>
      )}

      {flow.step === "otp" && (
        <AuthStep key="otp">
          <StepHeading
            title="Verify Identity"
            subtitle={`Validation code sent to ${flow.email}`}
            onChangeEmail={flow.changeEmail}
          />
          <View className="items-center gap-6">
            <OtpField value={flow.otp} onChange={flow.setOtp} error={flow.otpError} />
            <AuthButton
              label="Verify & Continue"
              loadingLabel="Verifying..."
              isLoading={flow.isLoading}
              disabled={flow.otp.length !== 6}
              onPress={flow.verifyCode}
            />
          </View>
        </AuthStep>
      )}

      {flow.step === "details" && (
        <AuthStep key="details">
          <StepHeading title="New Security" subtitle="Set a strong password for your account." />
          <View className="pb-4 gap-8">
            <View className="gap-3">
              <AuthField
                icon={KEY_ICON}
                placeholder="new password"
                secureTextEntry
                autoComplete="new-password"
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => confirmRef.current?.focus()}
                {...form.field("password")}
              />
              <AuthField
                inputRef={confirmRef}
                icon={KEY_ICON}
                placeholder="confirm new password"
                secureTextEntry
                autoComplete="new-password"
                returnKeyType="done"
                onSubmitEditing={submitPassword}
                {...form.field("confirmPassword")}
              />
            </View>
            <AuthButton
              label="Update Password"
              loadingLabel="Updating Password..."
              isLoading={flow.isLoading}
              disabled={!form.isValid}
              onPress={submitPassword}
            />
          </View>
        </AuthStep>
      )}

      {flow.step === "success" && (
        <AuthSuccess
          title="Secure!"
          subtitle="Your password has been successfully updated."
          buttonLabel="Sign In Now"
          onPress={flow.backToLogin}
        />
      )}
    </View>
  );
}
