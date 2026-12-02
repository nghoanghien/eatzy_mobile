import React from "react";
import { Text, View } from "react-native";
import { AuthButton, AuthField, AuthStep, OtpField, StepHeading, sileo } from "@repo/app-ui";
import { DottedText, Pressable } from "@repo/ui";
import type { EmailCode } from "./useEmailCode";

interface EmailCodeStepsProps {
  flow: EmailCode;
  title: string;
  subtitle: string;
}

export function EmailCodeSteps({ flow, title, subtitle }: EmailCodeStepsProps) {
  if (flow.step === "email") {
    return (
      <AuthStep key="email">
        <StepHeading title={title} subtitle={subtitle} />
        <View className="gap-4">
          <AuthField
            size={64}
            icon={<Text className="text-sm font-extrabold text-gray-400">@</Text>}
            placeholder="e-mail address"
            keyboardType="email-address"
            autoComplete="email"
            returnKeyType="done"
            onSubmitEditing={() => void flow.sendCode()}
            {...flow.form.field("email")}
          />
          <AuthButton
            label="Send Code"
            loadingLabel="Sending..."
            isLoading={flow.isLoading}
            disabled={!flow.form.isValid}
            onPress={() => void flow.sendCode()}
          />
        </View>
      </AuthStep>
    );
  }
  return (
    <AuthStep key="code">
      <StepHeading title="Validation" subtitle={`Code sent to ${flow.email}`} onChangeEmail={flow.changeEmail} />
      <View className="items-center gap-6">
        <OtpField value={flow.code} onChange={flow.setCode} error={flow.codeError} />
        <AuthButton
          label="Verify & Continue"
          loadingLabel="Verifying..."
          isLoading={flow.isLoading}
          disabled={flow.code.length !== 6}
          onPress={() => void flow.verify()}
        />
        <Pressable
          onPress={() => sileo.success({ title: "Code sent again", description: flow.email })}
          hitSlop={12}
          accessibilityRole="button"
          className="active:opacity-60"
        >
          <DottedText className="text-[11px] font-bold text-gray-400">Resend code</DottedText>
        </Pressable>
      </View>
    </AuthStep>
  );
}
