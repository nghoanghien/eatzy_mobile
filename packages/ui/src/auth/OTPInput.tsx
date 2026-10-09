import React, { useRef } from "react";
import {
  View,
  Text,
  TextInput,
  type NativeSyntheticEvent,
  type TextInputKeyPressEventData,
} from "react-native";
import { cn } from "../tailwind";

export interface OTPInputProps {
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  length?: number;
}

export const OTPInput: React.FC<OTPInputProps> = ({
  value,
  onChange,
  error,
  length = 6,
}) => {
  const inputRefs = useRef<Array<TextInput | null>>([]);

  const digits = Array.from({ length }, (_, i) => value[i] || "");

  const handleDigitChange = (text: string, index: number) => {
    // Handle paste of full or partial code
    if (text.length > 1) {
      const sanitized = text.replace(/[^0-9]/g, "").slice(0, length);
      onChange(sanitized);
      const nextFocus = Math.min(sanitized.length, length - 1);
      inputRefs.current[nextFocus]?.focus();
      return;
    }

    const digit = text.replace(/[^0-9]/g, "");
    const chars = value.split("");
    chars[index] = digit;
    const newValue = chars.join("").slice(0, length);
    onChange(newValue);

    if (digit && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (
    e: NativeSyntheticEvent<TextInputKeyPressEventData>,
    index: number
  ) => {
    if (e.nativeEvent.key === "Backspace") {
      if (!digits[index] && index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
    }
  };

  return (
    <View className="my-2">
      <View className="flex-row items-center justify-between gap-2">
        {digits.map((digit, index) => {
          const isFilled = Boolean(digit);
          return (
            <View
              key={index}
              className={cn(
                "w-12 h-14 rounded-2xl bg-gray-100 items-center justify-center border-2",
                isFilled
                  ? "bg-white border-gray-900"
                  : error
                    ? "bg-red-50 border-red-400"
                    : "border-transparent"
              )}
            >
              <TextInput
                ref={(el) => {
                  inputRefs.current[index] = el;
                }}
                value={digit}
                onChangeText={(text) => handleDigitChange(text, index)}
                onKeyPress={(e) => handleKeyPress(e, index)}
                keyboardType="number-pad"
                maxLength={length}
                selectTextOnFocus
                className="w-full h-full text-center text-xl font-black text-gray-900"
              />
            </View>
          );
        })}
      </View>

      {error ? (
        <Text className="text-[11px] text-red-500 font-bold text-center mt-2 uppercase tracking-wide">
          {error}
        </Text>
      ) : null}
    </View>
  );
};

export default OTPInput;
