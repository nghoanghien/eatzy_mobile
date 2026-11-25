import React, { useRef, useState } from "react";
import { Keyboard, TextInput, View } from "react-native";
import { router } from "expo-router";
import { AuthButton, AuthField, AuthSheetHeader, AuthStep, StepHeading, useAuthForm } from "@repo/app-ui";
import { Key } from "@repo/ui";
import { AuthHero } from "./AuthHero";
import { EmailCodeSteps } from "./EmailCodeSteps";
import { SLOGAN } from "./LoginScreen";
import { StepsDone } from "./StepsDone";
import { useEmailCode, wait } from "./useEmailCode";

const KEY = <Key size={16} color="#9CA3AF" strokeWidth={3} />;

const getIssues = ({ password, again }: { password: string; again: string }) => [
  ...(password.length < 8 ? [{ path: ["password"], message: "Use at least 8 characters" }] : []),
  ...(password !== again ? [{ path: ["again"], message: "The passwords are not the same" }] : []),
];

export function ForgotPasswordScreen() {
  const [step, setStep] = useState<"code" | "password" | "done">("code");
  const [isLoading, setIsLoading] = useState(false);
  const flow = useEmailCode(() => setStep("password"));
  const form = useAuthForm({ password: "", again: "" }, getIssues);
  const againRef = useRef<TextInput>(null);

  const save = async () => {
    if (!form.isValid || isLoading) return;
    Keyboard.dismiss();
    setIsLoading(true);
    await wait(1200);
    setIsLoading(false);
    setStep("done");
  };

  return (
    <AuthHero>
      <AuthSheetHeader slogan={SLOGAN} action={step === "done" ? undefined : "Log in"} onAction={() => router.back()} />
      {step === "code" ? (
        <EmailCodeSteps flow={flow} title="Lost Key?" subtitle="Enter your email to get a new password." />
      ) : step === "password" ? (
        <AuthStep key="password">
          <StepHeading title="New Password" subtitle="Set a strong password for your account." />
          <View className="gap-4">
            <AuthField
              icon={KEY}
              placeholder="new password"
              secureTextEntry
              canReveal
              autoComplete="new-password"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => againRef.current?.focus()}
              {...form.field("password")}
            />
            <AuthField
              inputRef={againRef}
              icon={KEY}
              placeholder="confirm password"
              secureTextEntry
              autoComplete="new-password"
              returnKeyType="done"
              onSubmitEditing={() => void save()}
              {...form.field("again")}
            />
            <AuthButton
              label="Update Password"
              loadingLabel="Updating..."
              isLoading={isLoading}
              disabled={!form.isValid}
              onPress={() => void save()}
            />
          </View>
        </AuthStep>
      ) : (
        <StepsDone
          title="All Set!"
          subtitle="Your new password is ready to use."
          buttonLabel="Back to Log In"
          onPress={() => router.back()}
        />
      )}
    </AuthHero>
  );
}
