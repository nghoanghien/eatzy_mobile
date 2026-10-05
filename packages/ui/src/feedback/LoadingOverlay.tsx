import React from "react";
import { View, Text, Modal, ActivityIndicator } from "react-native";
import { Motion } from "../motion";

export interface LoadingOverlayProps {
  isLoading: boolean;
  message?: string;
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({
  isLoading,
  message = "Đang xử lý...",
}) => {
  if (!isLoading) return null;

  return (
    <Modal transparent animationType="fade" visible={isLoading}>
      <View className="flex-1 bg-black/70 items-center justify-center p-4">
        <Motion.View
          from={{ opacity: 0, scale: 0.88 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "timing", duration: 180 }}
          className="bg-dark-card border border-dark-border px-8 py-6 rounded-3xl items-center gap-3 shadow-2xl min-w-[180px]"
        >
          <ActivityIndicator size="large" color="#84CC16" />
          <Text className="text-white text-sm font-medium text-center">{message}</Text>
        </Motion.View>
      </View>
    </Modal>
  );
};

export default LoadingOverlay;
