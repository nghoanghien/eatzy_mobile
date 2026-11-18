import React, { useState, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  type KeyboardTypeOptions,
  type ReturnKeyTypeOptions,
} from "react-native";
import { cn } from "../tailwind";

export interface AuthInputCapsuleProps {
  icon: React.ReactNode;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  error?: string | null;
  secureTextEntry?: boolean;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  autoCorrect?: boolean;
  rightElement?: React.ReactNode;
  inputRef?: React.Ref<TextInput>;
  onSubmitEditing?: () => void;
  returnKeyType?: ReturnKeyTypeOptions;
  testID?: string;
}

export const AuthInputCapsule: React.FC<AuthInputCapsuleProps> = ({
  icon,
  value,
  onChangeText,
  placeholder,
  error,
  secureTextEntry = false,
  keyboardType = "default",
  autoCapitalize = "none",
  autoCorrect = false,
  rightElement,
  inputRef,
  onSubmitEditing,
  returnKeyType,
  testID,
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const localRef = useRef<TextInput>(null);

  // Guarantee valid ref regardless of whether parent passed inputRef
  const resolvedRef =
    inputRef && typeof inputRef === "object" && "current" in inputRef
      ? (inputRef as React.RefObject<TextInput>)
      : localRef;

  const handleTouchFocus = () => {
    resolvedRef.current?.focus();
  };

  return (
    <View className="mb-2.5" collapsable={false}>
      <View
        collapsable={false}
        onTouchStart={handleTouchFocus}
        className={cn(
          "w-full min-h-[60px] rounded-full flex-row items-center pl-1.5 pr-4 border-[1.5px]",
          isFocused
            ? "bg-white border-gray-900"
            : error
              ? "bg-red-50 border-red-500"
              : "bg-gray-100 border-transparent",
        )}
      >
        {/* Left Circular Badge */}
        <View
          pointerEvents="none"
          className="w-11 h-11 rounded-full bg-white items-center justify-center mr-3 border border-gray-100 shadow-sm"
        >
          {icon}
        </View>

        {/* Input Surface */}
        <TextInput
          ref={resolvedRef}
          testID={testID}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder={placeholder}
          accessibilityLabel={placeholder}
          placeholderTextColor="#9CA3AF"
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={autoCorrect}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          focusable={true}
          accessible={true}
          style={{ paddingVertical: 12 }}
          className="flex-1 min-w-0 min-h-[56px] text-[15px] font-bold text-gray-900"
        />

        {/* Optional Right Action (e.g., eye toggle) */}
        {rightElement}
      </View>

      {/* Realtime Error Message */}
      {error ? (
        <Text className="text-[10px] text-red-500 font-bold ml-6 mt-1 uppercase tracking-wide">
          {error}
        </Text>
      ) : null}
    </View>
  );
};

export default AuthInputCapsule;
