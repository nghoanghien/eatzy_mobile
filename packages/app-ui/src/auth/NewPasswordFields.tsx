import React, { useRef } from "react";
import type { TextInput } from "react-native";
import { newPasswordIssues, type PasswordLanguage } from "@repo/api";
import { Key } from "@repo/ui";
import { AuthField } from "./AuthParts";
import { useAuthForm } from "./useAuthForm";

export const KEY_ICON = <Key size={16} color="#9CA3AF" strokeWidth={3} />;
const EMPTY = { password: "", again: "" };
const ISSUES = {
  en: (values: typeof EMPTY) => newPasswordIssues(values, "en"),
  vi: (values: typeof EMPTY) => newPasswordIssues(values, "vi"),
};

export const useNewPassword = (language: PasswordLanguage) => useAuthForm(EMPTY, ISSUES[language]);

/** A new password, twice. */
export function NewPasswordFields({
  form,
  onSubmit,
  firstRef,
}: {
  form: ReturnType<typeof useNewPassword>;
  onSubmit: () => void;
  /** For the field above, which goes on to this one. */
  firstRef?: React.RefObject<TextInput>;
}) {
  const againRef = useRef<TextInput>(null);
  return (
    <>
      <AuthField
        inputRef={firstRef}
        icon={KEY_ICON}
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
        icon={KEY_ICON}
        placeholder="confirm new password"
        secureTextEntry
        autoComplete="new-password"
        returnKeyType="done"
        onSubmitEditing={onSubmit}
        {...form.field("again")}
      />
    </>
  );
}
