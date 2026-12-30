import React, { useRef, useState } from "react";
import { Keyboard, Text, View, type TextInput } from "react-native";
import { AuthButton, AuthField, AuthSheetHeader, AuthStep, FieldError, StepHeading } from "./AuthParts";
import { useBackHandler } from "../chat/useBackHandler";
import { EmailCodeStep } from "./EmailCodeStep";
import { useEmailForm } from "./ForgotPassword";
import { NewPasswordFields, useNewPassword } from "./NewPasswordFields";
import { StepsDone } from "./StepsDone";

const messageOf = (error: unknown) => {
  const message = (error as { message?: unknown } | null)?.message;
  return typeof message === "string" && message ? message : "Something went wrong. Please try again.";
};

/** The address belongs to somebody who does something else on Eatzy. */
export class OtherAccountError extends Error {
  constructor() {
    super("This email address belongs to another kind of account. Please use another one.");
  }
}

interface Credentials {
  email: string;
  password: string;
}

interface PartnerSignUpProps {
  slogan: string;
  title: string;
  /** What is said once there is an account, and what they go on with. */
  done: { subtitle: string; buttonLabel: string };
  register: (credentials: Credentials) => Promise<unknown>;
  verify: (email: string, code: string) => Promise<unknown>;
  resend: (email: string) => Promise<unknown>;
  /** Signs in. Whoever has applied before goes on from there, and gets `true`; the others see that they are done. */
  enter: (credentials: Credentials) => Promise<boolean>;
  onApply: () => void;
  onLogin: () => void;
}

/**
 * An account comes first: an email address with a password, and the code that was sent to it. What somebody applies
 * with needs them to be signed in.
 */
export function PartnerSignUp({
  slogan,
  title,
  done,
  register,
  verify,
  resend,
  enter,
  onApply,
  onLogin,
}: PartnerSignUpProps) {
  const [step, setStep] = useState<"account" | "code" | "done">("account");
  const [error, setError] = useState<string>();
  const [isLoading, setIsLoading] = useState(false);
  const emailForm = useEmailForm();
  const passwordForm = useNewPassword();
  const isConfirmed = useRef(false);
  const passwordRef = useRef<TextInput>(null);
  const email = emailForm.values.email.trim();
  const isReady = emailForm.isValid && passwordForm.isValid;
  useBackHandler(true, step === "account" ? onLogin : step === "code" ? () => setStep("account") : onApply);

  const goOn = async () => {
    if (!(await enter({ email, password: passwordForm.read().values.password }))) setStep("done");
  };

  /** The address has an account already. With the right password it is theirs, so they go on from where it is. */
  const goOnAsKnown = async () => {
    try {
      await goOn();
    } catch (failure) {
      if (/not active yet|kích hoạt/i.test(messageOf(failure))) {
        // A code that was sent less than a minute ago still works
        await resend(email).catch(() => undefined);
        setStep("code");
      } else if (failure instanceof OtherAccountError) throw failure;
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
      await register({ email, password: next.values.password }).then(
        () => setStep("code"),
        (failure: unknown) => {
          if (/already exists/i.test(messageOf(failure))) return goOnAsKnown();
          throw failure;
        },
      );
    } catch (failure) {
      setError(messageOf(failure));
    } finally {
      setIsLoading(false);
    }
  };

  const check = async (code: string) => {
    // A code works once: when only the login failed, the next try starts there
    if (!isConfirmed.current) await verify(email, code);
    isConfirmed.current = true;
    await goOn();
  };

  return (
    <View>
      <AuthSheetHeader slogan={slogan} action={step === "done" ? undefined : "Log in"} onAction={onLogin} />
      {step === "account" ? (
        <AuthStep key="account">
          <StepHeading title={title} subtitle="Start with an account. We'll send a code to your email." />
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
          onResend={() => resend(email)}
          onCheck={check}
        />
      ) : (
        <StepsDone title="Access Granted" {...done} onPress={onApply} />
      )}
    </View>
  );
}
