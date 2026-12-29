import React, { useEffect, useState } from "react";
import { Keyboard, View } from "react-native";
import { passwordMessage, type PasswordLanguage } from "@repo/api";
import { DottedText, Pressable } from "@repo/ui";
import { sileo } from "../toast/sileo";
import { AuthButton, AuthStep, OtpField, StepHeading } from "./AuthParts";

const RESEND_AFTER_SECONDS = 60;

interface EmailCodeStepProps {
  email: string;
  title: string;
  /** Checks the code; what it throws is shown under the boxes. */
  onCheck: (code: string) => Promise<unknown>;
  onResend: () => Promise<unknown>;
  onChangeEmail: () => void;
  language?: PasswordLanguage;
}

/** The six digits that were sent to an email address, and another code after a minute. */
export function EmailCodeStep({ email, title, onCheck, onResend, onChangeEmail, language = "en" }: EmailCodeStepProps) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [isLoading, setIsLoading] = useState(false);
  const [wait, setWait] = useState(RESEND_AFTER_SECONDS);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const check = async (value: string) => {
    if (value.length !== 6 || isLoading) return;
    Keyboard.dismiss();
    setIsLoading(true);
    setError(undefined);
    try {
      await onCheck(value);
    } catch (failure) {
      setError(passwordMessage(failure, language));
    } finally {
      setIsLoading(false);
    }
  };
  const change = (value: string) => {
    if (isLoading) return;
    setCode(value);
    setError(undefined);
    // The number pad covers the button and has no key to put it away
    if (value !== code) void check(value);
  };
  const resend = async () => {
    if (wait > 0 || isLoading) return;
    setWait(RESEND_AFTER_SECONDS);
    change("");
    try {
      await onResend();
      sileo.success({ title: language === "vi" ? "Đã gửi lại mã" : "Code sent again", description: email });
    } catch (failure) {
      setError(passwordMessage(failure, language));
    }
  };

  return (
    <AuthStep>
      <StepHeading title={title} subtitle={`Code sent to ${email}`} onChangeEmail={onChangeEmail} />
      <View className="items-center gap-6">
        <OtpField value={code} onChange={change} error={error} />
        <AuthButton
          label="Verify & Continue"
          loadingLabel="Verifying..."
          isLoading={isLoading}
          disabled={code.length !== 6}
          onPress={() => void check(code)}
        />
        <Pressable
          onPress={() => void resend()}
          disabled={wait > 0}
          hitSlop={12}
          accessibilityRole="button"
          className="active:opacity-60"
        >
          <DottedText className="text-[11px] font-bold text-gray-400">
            {wait > 0 ? `Resend code in ${wait}s` : "Resend code"}
          </DottedText>
        </Pressable>
      </View>
    </AuthStep>
  );
}
