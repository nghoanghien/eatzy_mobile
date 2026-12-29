import React, { useEffect, useRef, useState } from "react";
import { BackHandler, Keyboard, Text, View } from "react-native";
import { passwordMessage, type PasswordLanguage, type PasswordResetApi } from "@repo/api";
import { emailVerificationSchema } from "@repo/lib";
import { AuthButton, AuthField, AuthSheetHeader, AuthStep, FieldError, StepHeading } from "./AuthParts";
import { EmailCodeStep } from "./EmailCodeStep";
import { NewPasswordFields, useNewPassword } from "./NewPasswordFields";
import { StepsDone } from "./StepsDone";
import { useAuthForm } from "./useAuthForm";

const emailIssues = (language: PasswordLanguage) => (values: { email: string }) =>
  emailVerificationSchema.safeParse({ email: values.email.trim() }).success
    ? undefined
    : [{ path: ["email"], message: language === "vi" ? "Email không hợp lệ" : "Enter a valid email address" }];
const EMAIL_ISSUES = { en: emailIssues("en"), vi: emailIssues("vi") };

/** Whether the email address of an auth form is one. */
export const useEmailForm = (language: PasswordLanguage) => useAuthForm({ email: "" }, EMAIL_ISSUES[language]);

interface ForgotPasswordProps {
  api: PasswordResetApi;
  /** Back to the login. */
  onLeave: () => void;
  slogan?: string;
  language?: PasswordLanguage;
}

/** What is on the sheet for a forgotten password: the email address, the code, and the new password. */
export function ForgotPassword({ api, onLeave, slogan, language = "en" }: ForgotPasswordProps) {
  const [step, setStep] = useState<"email" | "code" | "password" | "done">("email");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [isLoading, setIsLoading] = useState(false);
  const emailForm = useEmailForm(language);
  const passwordForm = useNewPassword(language);
  const email = emailForm.values.email.trim();

  const open = (next: typeof step) => {
    setError(undefined);
    setStep(next);
  };
  const latestBack = useRef(onLeave);
  latestBack.current = step === "code" || step === "password" ? () => open("email") : onLeave;
  useEffect(() => {
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      latestBack.current();
      return true;
    });
    return () => listener.remove();
  }, []);

  const run = async (work: () => Promise<unknown>, next: typeof step) => {
    if (isLoading) return;
    Keyboard.dismiss();
    setIsLoading(true);
    setError(undefined);
    try {
      await work();
      open(next);
    } catch (failure) {
      setError(passwordMessage(failure, language));
    } finally {
      setIsLoading(false);
    }
  };
  const sendCode = () => {
    const { values, isValid } = emailForm.read();
    if (isValid) void run(() => api.forgotPassword(values.email.trim()), "code");
  };
  const save = () => {
    const { values, isValid } = passwordForm.read();
    if (isValid) void run(() => api.resetPassword(email, code, values.password), "done");
  };

  return (
    <View>
      <AuthSheetHeader slogan={slogan} action={step === "done" ? undefined : "Log in"} onAction={onLeave} />
      {step === "email" ? (
        <AuthStep key="email">
          <StepHeading title="Lost Key?" subtitle="Enter your email to get a new password." />
          <View className="gap-4">
            <AuthField
              size={64}
              icon={<Text className="text-sm font-extrabold text-gray-400">@</Text>}
              placeholder="e-mail address"
              keyboardType="email-address"
              autoComplete="email"
              returnKeyType="done"
              onSubmitEditing={sendCode}
              {...emailForm.field("email")}
            />
            <FieldError>{error}</FieldError>
            <AuthButton
              label="Send Code"
              loadingLabel="Sending..."
              isLoading={isLoading}
              disabled={!emailForm.isValid}
              onPress={sendCode}
            />
          </View>
        </AuthStep>
      ) : step === "code" ? (
        <EmailCodeStep
          key="code"
          title="Validation"
          email={email}
          language={language}
          onChangeEmail={() => open("email")}
          onResend={() => api.forgotPassword(email)}
          onCheck={async (value) => {
            await api.checkPasswordCode(email, value);
            setCode(value);
            open("password");
          }}
        />
      ) : step === "password" ? (
        <AuthStep key="password">
          <StepHeading title="New Password" subtitle="Set a strong password for your account." />
          <View className="gap-4">
            <NewPasswordFields form={passwordForm} onSubmit={save} />
            <FieldError>{error}</FieldError>
            <AuthButton
              label="Update Password"
              loadingLabel="Updating..."
              isLoading={isLoading}
              disabled={!passwordForm.isValid}
              onPress={save}
            />
          </View>
        </AuthStep>
      ) : (
        <StepsDone
          title="All Set!"
          subtitle="Your new password is ready to use."
          buttonLabel="Back to Log In"
          onPress={onLeave}
        />
      )}
    </View>
  );
}
