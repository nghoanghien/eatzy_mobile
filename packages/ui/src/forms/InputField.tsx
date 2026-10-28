import React from "react";
import { View, Text, TextInput, TextInputProps, ViewStyle } from "react-native";
import { cn } from "../tailwind";

export interface InputFieldProps extends TextInputProps {
  label: string;
  error?: string;
  required?: boolean;
  containerClassName?: string;
  className?: string;
  containerStyle?: ViewStyle;
}

export const InputField = React.forwardRef<TextInput, InputFieldProps>(
  ({ label, error, required, containerClassName, className, containerStyle, style, ...props }, ref) => {
    return (
      <View className={cn("mb-4", containerClassName)} style={containerStyle}>
        <View className="flex-row items-center mb-1.5 pl-1">
          <Text className="text-gray-300 text-sm font-medium">{label}</Text>
          {required && <Text className="text-red-500 ml-1">*</Text>}
        </View>
        <TextInput
          ref={ref}
          placeholderTextColor="#6B7280"
          className={cn(
            "w-full bg-dark-card border border-dark-border text-white px-4 py-3.5 rounded-2xl text-base",
            error && "border-red-500 bg-red-950/20",
            className
          )}
          style={style}
          {...props}
        />
        {error ? <Text className="text-red-400 text-xs mt-1 pl-1">{error}</Text> : null}
      </View>
    );
  }
);

InputField.displayName = "InputField";
export default InputField;
