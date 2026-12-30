import React, { useRef, useState } from "react";
import { Keyboard, Text, View, type TextInput } from "react-native";
import { authApi } from "@repo/api";
import {
  AuthButton,
  AuthField,
  AuthSheetHeader,
  AuthStep,
  EmailCodeStep,
  FieldError,
  NewPasswordFields,
  StepHeading,
  StepsDone,
  useAuthSheet,
  useBackHandler,
  useEmailForm,
  useNewPassword,
} from "@repo/app-ui";
import { firstPage } from "@/features/auth/application";
import { SLOGAN } from "@/features/auth/LoginScreen";
import { signIn, signOut } from "@/features/auth/session";

const messageOf = (error: unknown) => {
  const message = (error as { message?: unknown } | null)?.message;
  return typeof message === "string" && message ? message : "Something went wrong. Please try again.";
};

/**
 * An account comes first: an email address with a password, and the code that was sent to it. The documents need
 * somebody who is signed in.
 */
export function AccountSteps() {
  const { goTo } = useAuthSheet();
  const [step, setStep] = useState<"account" | "code" | "done">("account");
  const [error, setError] = useState<string>();
  const [isLoading, setIsLoading] = useState(false);
  const emailForm = useEmailForm();
  const passwordForm = useNewPassword();
  const isConfirmed = useRef(false);
  const passwordRef = useRef<TextInput>(null);
  const email = emailForm.values.email.trim();
  const isReady = emailForm.isValid && passwordForm.isValid;
  const toLogin = () => goTo("/login");
  const toDocuments = () => goTo("/application");
  useBackHandler(true, step === "account" ? toLogin : step === "code" ? () => setStep("account") : toDocuments);

  /** On to the documents, or to where an application that was already sent stands. */
  const enter = async () => {
    const user = await signIn({ email, password: passwordForm.read().values.password });
    if (user.role?.name !== "DRIVER") {
      await signOut();
      throw new Error("This email address belongs to another kind of account. Please use another one.");
    }
    const page = await firstPage();
    if (page === "/application") setStep("done");
    else goTo(page);
  };

  /** The address has an account already. With the right password it is theirs, so they go on from where it is. */
  const enterExisting = async () => {
    try {
      await enter();
    } catch (failure) {
      const message = messageOf(failure);
      if (/not active yet|kích hoạt/i.test(message)) {
        // A code that was sent less than a minute ago still works
        await authApi.resendVerification(email).catch(() => undefined);
        setStep("code");
      } else if (message.startsWith("This email address")) throw failure;
      else throw new Error("This email address already has an account. Log in, or use another one.");
    }
  };

  const start = async () => {
    const next = passwordForm.read();
    if (!emailForm.isValid || !next.isValid || isLoading) return;
    Keyboard.dismiss();
    setIsLoading(true);
    setError(undefined);
    isConfirmed.current = false;
    try {
      await authApi.registerDriver({ email, password: next.values.password }).then(
        () => setStep("code"),
        (failure: unknown) => {
          if (/already exists/i.test(messageOf(failure))) return enterExisting();
          throw failure;
        },
      );
    } catch (failure) {
      setError(messageOf(failure));
    } finally {
      setIsLoading(false);
    }
  };

  const verify = async (code: string) => {
    // A code works once: when only the login failed, the next try starts there
    if (!isConfirmed.current) await authApi.verifyEmailOtp(email, code);
    isConfirmed.current = true;
    await enter();
  };

  return (
    <View>
      <AuthSheetHeader slogan={SLOGAN} action={step === "done" ? undefined : "Log in"} onAction={toLogin} />
      {step === "account" ? (
        <AuthStep key="account">
          <StepHeading title="Become a Partner" subtitle="Start with an account. We'll send a code to your email." />
          <View className="gap-4">
            <AuthField
              icon={<Text className="text-sm font-extrabold text-gray-400">@</Text>}
              placeholder="e-mail address"
              keyboardType="email-address"
              autoComplete="email"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => passwordRef.current?.focus()}
              {...emailForm.field("email")}
            />
            <NewPasswordFields firstRef={passwordRef} form={passwordForm} onSubmit={() => void start()} />
            <FieldError>{error}</FieldError>
            <AuthButton
              label="Send Code"
              loadingLabel="Sending..."
              isLoading={isLoading}
              disabled={!isReady}
              onPress={() => void start()}
            />
          </View>
        </AuthStep>
      ) : step === "code" ? (
        <EmailCodeStep
          key="code"
          title="Validation"
          email={email}
          onChangeEmail={() => setStep("account")}
          onResend={() => authApi.resendVerification(email)}
          onCheck={verify}
        />
      ) : (
        <StepsDone
          title="Access Granted"
          subtitle="Next we need a few documents. Have your ID, license and vehicle papers at hand."
          buttonLabel="Start My Application"
          onPress={toDocuments}
        />
      )}
    </View>
  );
}
