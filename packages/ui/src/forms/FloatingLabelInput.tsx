import React from "react";
import { View, Text, TextInput, TextInputProps } from "react-native";
import { cn } from "../tailwind";

export interface FloatingLabelInputProps extends TextInputProps {
  label: string;
  error?: string;
  className?: string;
}

export const FloatingLabelInput = React.forwardRef<TextInput, FloatingLabelInputProps>(
  ({ label, error, className, ...props }, ref) => {
    return (
      <View className="mb-4">
        <View className="bg-dark-card border border-dark-border rounded-2xl px-4 py-2">
          <Text className="text-gray-400 text-xs font-medium">{label}</Text>
          <TextInput
            ref={ref}
            placeholderTextColor="#6B7280"
            className={cn("text-white text-base py-1", className)}
            {...props}
          />
        </View>
        {error && <Text className="text-red-400 text-xs mt-1 pl-1">{error}</Text>}
      </View>
    );
  }
);

FloatingLabelInput.displayName = "FloatingLabelInput";

// Backward compatibility re-exports
export * from "./NumberInput";
export * from "./CustomSelect";
export * from "./AddressFields";
