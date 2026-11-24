import React from "react";
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  StyleSheet,
} from "react-native";
import { cn } from "../tailwind";
import { haptic } from "../utils/haptics";
import type { AccessibilityState } from "react-native";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "warning"
  | "danger"
  | "outline"
  | "ghost"
  | "glass";
export type ButtonSize = "sm" | "md" | "lg";
export type ButtonHaptic = "none" | "selection" | "light" | "medium";

const shadows = StyleSheet.create({
  primary: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
});

export interface ButtonProps {
  children: React.ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  className?: string;
  style?: ViewStyle;
  textStyle?: TextStyle;
  haptic?: ButtonHaptic;
  accessibilityState?: AccessibilityState;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = "primary",
  size = "md",
  isLoading = false,
  disabled = false,
  onPress,
  className,
  style,
  textStyle,
  haptic: hapticProp = "none",
  accessibilityState,
}) => {
  const getVariantClasses = () => {
    switch (variant) {
      case "primary":
        return {
          container: "bg-lime-500",
          text: "text-black font-bold",
        };
      case "secondary":
        return {
          container: "bg-lime-300",
          text: "text-black font-semibold",
        };
      case "warning":
        return {
          container: "bg-amber-500",
          text: "text-black font-bold",
        };
      case "danger":
        return {
          container: "bg-red-500",
          text: "text-white font-bold",
        };
      case "outline":
        return {
          container: "border border-dark-border bg-transparent",
          text: "text-white font-medium",
        };
      case "ghost":
        return {
          container: "bg-transparent",
          text: "text-gray-300 font-medium",
        };
      case "glass":
        return {
          container: "bg-white/10 border border-white/20",
          text: "text-white font-medium",
        };
      default:
        return {
          container: "bg-lime-500",
          text: "text-black font-bold",
        };
    }
  };

  const getSizeClasses = () => {
    switch (size) {
      case "sm":
        return {
          container: "py-2 px-3.5 rounded-full",
          text: "text-xs",
        };
      case "lg":
        return {
          container: "py-4 px-6 rounded-full",
          text: "text-base",
        };
      case "md":
      default:
        return {
          container: "py-3 px-5 rounded-full",
          text: "text-sm",
        };
    }
  };

  const vClass = getVariantClasses();
  const sClass = getSizeClasses();

  const handlePress = () => {
    if (hapticProp === "selection") {
      haptic.selection();
    } else if (hapticProp === "light") {
      haptic.light();
    } else if (hapticProp === "medium") {
      haptic.medium();
    }
    onPress?.();
  };

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      disabled={disabled || isLoading}
      accessibilityRole="button"
      accessibilityState={{
        ...accessibilityState,
        disabled: disabled || isLoading,
        busy: isLoading,
      }}
      onPress={handlePress}
      className={cn(
        "items-center justify-center flex-row gap-2",
        sClass.container,
        vClass.container,
        disabled && "opacity-50",
        className,
      )}
      style={[variant === "primary" ? shadows.primary : undefined, style]}
    >
      {isLoading ? (
        <ActivityIndicator
          size="small"
          color={variant === "primary" ? "#000000" : "#FFFFFF"}
        />
      ) : typeof children === "string" ? (
        <Text className={cn(vClass.text, sClass.text)} style={textStyle}>
          {children}
        </Text>
      ) : (
        children
      )}
    </TouchableOpacity>
  );
};

export default Button;
