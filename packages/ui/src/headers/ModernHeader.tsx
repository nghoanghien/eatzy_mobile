import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { cn } from "../tailwind";

export interface ModernHeaderProps {
  title: string;
  subtitle?: string;
  leftAction?: {
    label?: string;
    onPress: () => void;
  };
  rightAction?: {
    label?: string;
    onPress: () => void;
  };
  className?: string;
}

export const ModernHeader: React.FC<ModernHeaderProps> = ({
  title,
  subtitle,
  leftAction,
  rightAction,
  className,
}) => {
  return (
    <View className={cn("flex-row items-center justify-between px-4 py-3 bg-dark/90 border-b border-dark-border", className)}>
      <View className="w-16 items-start">
        {leftAction ? (
          <TouchableOpacity onPress={leftAction.onPress} className="py-1">
            <Text className="text-lime-400 font-semibold text-sm">{leftAction.label || "←"}</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <View className="items-center flex-1">
        <Text className="text-white font-bold text-base tracking-wide" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? <Text className="text-gray-400 text-xs mt-0.5">{subtitle}</Text> : null}
      </View>

      <View className="w-16 items-end">
        {rightAction ? (
          <TouchableOpacity onPress={rightAction.onPress} className="py-1">
            <Text className="text-lime-400 font-semibold text-sm">{rightAction.label || "..."}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
};

export const ModalHeader: React.FC<{ title: string; onClose: () => void }> = ({ title, onClose }) => {
  return (
    <View className="flex-row items-center justify-between p-4 border-b border-dark-border">
      <Text className="text-white font-bold text-lg">{title}</Text>
      <TouchableOpacity onPress={onClose} className="w-8 h-8 rounded-full bg-dark-border items-center justify-center">
        <Text className="text-gray-300 text-sm font-bold">✕</Text>
      </TouchableOpacity>
    </View>
  );
};

export default ModernHeader;
