import React, { useRef } from "react";
import { AuthButton, AuthField, AuthSheetHeader, AuthStep, EmailCodeStep, StepHeading, StepsDone } from "@repo/app-ui";
import { Text, TextInput, View } from "react-native";
import { Key, Phone, User } from "@repo/ui";
import { useRegistration } from "../hooks/useRegistration";
import { BirthDateField } from "./BirthDateField";

const KEY_ICON = <Key size={16} color="#9CA3AF" strokeWidth={3} />;

export function MobileRegisterDrawer() {
  const flow = useRegistration();
  const { info, submitInfo } = flow;
  const phoneRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);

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
              onSubmitEditing={flow.submitEmail}
              {...flow.emailForm.field("email")}
            />
            <AuthButton label="Next Step" disabled={!flow.emailForm.isValid} onPress={flow.submitEmail} />
          </View>
        </AuthStep>
      )}

      {flow.step === "otp" && (
        <EmailCodeStep
          key="otp"
          email={flow.email}
          title="Verify Email"
          onCheck={flow.verify}
          onResend={flow.resend}
          onChangeEmail={flow.changeEmail}
        />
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
            {flow.error ? <Text className="mt-5 px-2 text-sm font-bold text-red-500">{flow.error}</Text> : null}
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
        <StepsDone
          title="Perfect!"
          subtitle="Your account is ready for culinary exploration."
          buttonLabel="Log In Now"
          onPress={flow.backToLogin}
        />
      )}
    </View>
  );
}
