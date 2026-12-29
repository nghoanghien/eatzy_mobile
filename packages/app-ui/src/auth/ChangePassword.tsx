import React, { useRef, useState } from "react";
import { Keyboard, View, type TextInput } from "react-native";
import { passwordMessage, type PasswordLanguage } from "@repo/api";
import { sileo } from "../toast/sileo";
import { AuthButton, AuthField } from "./AuthParts";
import { KEY_ICON, NewPasswordFields, useNewPassword } from "./NewPasswordFields";

interface ChangePasswordProps {
  change: (current: string, next: string) => Promise<unknown>;
  onDone: () => void;
  language?: PasswordLanguage;
}

/** For somebody who is signed in; the session goes on with the new password. */
export function ChangePassword({ change, onDone, language = "en" }: ChangePasswordProps) {
  const [current, setCurrent] = useState("");
  const [error, setError] = useState<string>();
  const [isLoading, setIsLoading] = useState(false);
  const form = useNewPassword(language);
  const nextRef = useRef<TextInput>(null);
  const isReady = form.isValid && !!current;

  const save = async () => {
    const { values, isValid } = form.read();
    if (!isValid || !current || isLoading) return;
    Keyboard.dismiss();
    setIsLoading(true);
    setError(undefined);
    try {
      await change(current, values.password);
      sileo.success({ title: language === "vi" ? "Đã đổi mật khẩu" : "Your password is changed" });
      onDone();
    } catch (failure) {
      setError(passwordMessage(failure, language));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View className="mt-6 gap-4 rounded-[32px] border border-gray-100 bg-white p-5">
      <AuthField
        icon={KEY_ICON}
        placeholder="current password"
        secureTextEntry
        canReveal
        autoComplete="current-password"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => nextRef.current?.focus()}
        value={current}
        onChangeText={setCurrent}
        error={error}
      />
      <NewPasswordFields firstRef={nextRef} form={form} onSubmit={() => void save()} />
      <AuthButton
        label="Save password"
        loadingLabel="Saving..."
        hasArrow={false}
        isLoading={isLoading}
        disabled={!isReady}
        onPress={() => void save()}
      />
    </View>
  );
}
