import React, { useRef } from "react";
import { Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { Key, Phone, User } from "@repo/ui";
import { userInfoSchema } from "@repo/lib";
import { useAuthDrawer } from "../context/AuthDrawerContext";
import { useAuthForm } from "../hooks/useAuthForm";
import { useEmailCodeSteps } from "../hooks/useEmailCodeSteps";
import { AuthButton, AuthField, AuthSheetHeader, AuthStep, OtpField, StepHeading } from "./AuthParts";
import { AuthSuccess } from "./AuthSuccess";
import { BirthDateField } from "./BirthDateField";

const EMPTY = { fullName: "", phoneNumber: "", dateOfBirth: "", password: "", confirmPassword: "" };
const KEY_ICON = <Key size={16} color="#9CA3AF" strokeWidth={3} />;

const getIssues = (values: typeof EMPTY) =>
  userInfoSchema.safeParse({
    ...values,
    fullName: values.fullName.trim(),
    phoneNumber: values.phoneNumber.trim(),
    // The schema reads DD/MM/YYYY and always wants a date, but the field is optional: check a valid one when empty
    dateOfBirth: values.dateOfBirth ? values.dateOfBirth.split("-").reverse().join("/") : "01/01/2000",
  }).error?.issues;

export function MobileRegisterDrawer() {
  const { animateExit } = useAuthDrawer();
  const flow = useEmailCodeSteps();
  const info = useAuthForm(EMPTY, getIssues);
  const phoneRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);

  const submitInfo = () => {
    if (info.isValid) void flow.finish();
  };

  return (
    <View>
      <AuthSheetHeader action={flow.step === "success" ? undefined : "Log in"} onAction={flow.backToLogin} />

      {flow.step === "email" && (
        <AuthStep key="email">
          <StepHeading title="Enter Email" subtitle="We'll send you a verification code." />
          <View className="gap-4">
            <AuthField
              size={64}
              icon={<Text className="font-extrabold text-sm text-gray-400">@</Text>}
              placeholder="e-mail address"
              keyboardType="email-address"
              autoComplete="email"
              returnKeyType="done"
              onSubmitEditing={flow.sendCode}
              {...flow.emailForm.field("email")}
            />
            <AuthButton
              label="Next Step"
              loadingLabel="Validating..."
              isLoading={flow.isLoading}
              disabled={!flow.emailForm.isValid}
              onPress={flow.sendCode}
            />
          </View>
        </AuthStep>
      )}

      {flow.step === "otp" && (
        <AuthStep key="otp">
          <StepHeading title="Verify OTP" subtitle={`Sent to ${flow.email}`} onChangeEmail={flow.changeEmail} />
          <View className="items-center gap-6">
            <OtpField value={flow.otp} onChange={flow.setOtp} error={flow.otpError} />
            <AuthButton
              label="Verify Code"
              loadingLabel="Verifying..."
              isLoading={flow.isLoading}
              disabled={flow.otp.length !== 6}
              onPress={flow.verifyCode}
            />
            <Text className="text-[11px] leading-[16.5px] font-bold text-gray-400">Resend code in 45s</Text>
          </View>
        </AuthStep>
      )}

      {flow.step === "details" && (
        <AuthStep key="details">
          <StepHeading title="Profile Details" subtitle="Tell us a bit more about yourself." />
          <View className="pb-4">
            <View className="gap-3">
              <AuthField
                icon={<User size={16} color="#9CA3AF" strokeWidth={3} />}
                placeholder="full name"
                autoCapitalize="words"
                autoComplete="name"
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => phoneRef.current?.focus()}
                {...info.field("fullName")}
              />
              <AuthField
                inputRef={phoneRef}
                icon={<Phone size={16} color="#9CA3AF" strokeWidth={3} />}
                placeholder="phone number"
                keyboardType="phone-pad"
                autoComplete="tel"
                {...info.field("phoneNumber")}
              />
              <BirthDateField
                value={info.values.dateOfBirth}
                onChange={(date) => info.setValue("dateOfBirth", date)}
                error={info.field("dateOfBirth").error}
              />
              <AuthField
                inputRef={passwordRef}
                icon={KEY_ICON}
                placeholder="password"
                secureTextEntry
                autoComplete="new-password"
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => confirmRef.current?.focus()}
                {...info.field("password")}
              />
              <AuthField
                inputRef={confirmRef}
                icon={KEY_ICON}
                placeholder="confirm password"
                secureTextEntry
                autoComplete="new-password"
                returnKeyType="done"
                onSubmitEditing={submitInfo}
                {...info.field("confirmPassword")}
              />
            </View>
            <View className="mt-8">
              <AuthButton
                label="Complete Sign up"
                loadingLabel="Creating Account..."
                isLoading={flow.isLoading}
                disabled={!info.isValid}
                onPress={submitInfo}
              />
            </View>
          </View>
        </AuthStep>
      )}

      {flow.step === "success" && (
        <AuthSuccess
          title="Perfect!"
          subtitle="Your account is ready for culinary exploration."
          buttonLabel="Start Exploring Now"
          onPress={() => animateExit(() => router.replace("/home"))}
        />
      )}
    </View>
  );
}
