import React, { useEffect } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { cn } from "../tailwind";

import { Motion, AnimatePresence } from "../motion";

export interface ExportNotificationProps {
  isVisible: boolean;
  message?: string;
  type?: "success" | "error" | "info" | "warning";
  format?: string;
  autoHideDuration?: number;
  onClose?: () => void;
  className?: string;
}

export const ExportNotification: React.FC<ExportNotificationProps> = ({
  isVisible,
  message = "Thao tác thành công!",
  type = "success",
  autoHideDuration = 3500,
  onClose,
  className,
}) => {
  useEffect(() => {
    if (!isVisible) return;
    const timer = setTimeout(() => {
      onClose?.();
    }, autoHideDuration);
    return () => clearTimeout(timer);
  }, [isVisible, autoHideDuration, onClose]);

  return (
    <AnimatePresence>
      {isVisible && (
        <Motion.View
          from={{ opacity: 0, translateY: -40, scale: 0.95 }}
          animate={{ opacity: 1, translateY: 0, scale: 1 }}
          exit={{ opacity: 0, translateY: -30, scale: 0.95 }}
          transition={{ type: "spring", damping: 18, stiffness: 200 }}
          className={cn("absolute top-12 left-4 right-4 z-50", className)}
        >
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={onClose}
            className="bg-dark-card border border-lime-500/40 p-4 rounded-2xl shadow-xl flex-row items-center justify-between"
          >
            <Text className="text-white text-sm font-medium flex-1">{message}</Text>
            <Text className="text-lime-400 text-xs font-semibold ml-2">Đóng</Text>
          </TouchableOpacity>
        </Motion.View>
      )}
    </AnimatePresence>
  );
};

export default ExportNotification;
