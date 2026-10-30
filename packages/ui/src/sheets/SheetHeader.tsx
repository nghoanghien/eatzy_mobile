import React from "react";
import { View, Text, TouchableOpacity, StyleProp, ViewStyle } from "react-native";
import { X } from "lucide-react-native";
import { cn } from "../tailwind";

export interface SheetHeaderProps {
  title?: string;
  subtitle?: string;
  onClose?: () => void;
  showCloseButton?: boolean;
  rightAction?: React.ReactNode;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

export const SheetHeader: React.FC<SheetHeaderProps> = ({
  title,
  subtitle,
  onClose,
  showCloseButton = true,
  rightAction,
  className,
  style,
}) => {
  if (!title && !subtitle && !onClose && !rightAction) return null;

  return (
    <View
      className={cn(
        "px-5 py-3 border-b border-dark-border/80 flex-row items-center justify-between",
        className
      )}
      style={style}
    >
      <View className="flex-1 pr-2">
        {title && (
          <Text className="text-white font-extrabold text-base tracking-tight" numberOfLines={1}>
            {title}
          </Text>
        )}
        {subtitle && (
          <Text className="text-gray-400 text-xs mt-0.5" numberOfLines={1}>
            {subtitle}
          </Text>
        )}
      </View>

      <View className="flex-row items-center gap-2">
        {rightAction}
        {showCloseButton && onClose && (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Đóng bảng trượt"
            activeOpacity={0.7}
            onPress={onClose}
            className="w-8 h-8 rounded-full bg-dark-surface border border-dark-border items-center justify-center"
          >
            <X size={16} color="#9CA3AF" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

export default SheetHeader;
