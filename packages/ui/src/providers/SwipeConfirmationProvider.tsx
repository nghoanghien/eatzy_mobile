import React, { createContext, useContext, useState, useCallback, ReactNode } from "react";
import { View, Text, Modal, TouchableOpacity } from "react-native";
import { SwipeToConfirm } from "../primitives/SwipeToConfirm";

export interface SwipeConfirmationConfig {
  title: string;
  description: string;
  confirmText?: string;
  onConfirm: () => void | Promise<void>;
  type?: "warning" | "success" | "danger";
}

export interface SwipeConfirmationContextType {
  confirm: (config: SwipeConfirmationConfig) => void;
  abort: () => void;
}

const SwipeConfirmationContext = createContext<SwipeConfirmationContextType | undefined>(undefined);

export const SwipeConfirmationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [config, setConfig] = useState<SwipeConfirmationConfig>({
    title: "",
    description: "",
    onConfirm: () => {},
  });

  const confirm = useCallback((newConfig: SwipeConfirmationConfig) => {
    setConfig(newConfig);
    setIsOpen(true);
    setIsProcessing(false);
  }, []);

  const abort = useCallback(() => {
    setIsProcessing(false);
    setIsOpen(false);
  }, []);

  const handleConfirm = async () => {
    setIsProcessing(true);
    try {
      await config.onConfirm();
    } finally {
      setIsProcessing(false);
      setIsOpen(false);
    }
  };

  return (
    <SwipeConfirmationContext.Provider value={{ confirm, abort }}>
      {children}
      <Modal transparent visible={isOpen} animationType="fade" onRequestClose={abort}>
        <View className="flex-1 bg-black/75 items-center justify-center p-5">
          <View className="bg-dark-card border border-dark-border w-full max-w-sm rounded-3xl p-6 gap-4">
            <View className="flex-row justify-between items-center">
              <Text className="text-white font-bold text-lg">{config.title}</Text>
              <TouchableOpacity onPress={abort} disabled={isProcessing}>
                <Text className="text-gray-400 font-bold text-sm">✕</Text>
              </TouchableOpacity>
            </View>
            <Text className="text-gray-300 text-sm leading-5">{config.description}</Text>
            <View className="mt-2">
              <SwipeToConfirm
                text={config.confirmText || "Quẹt để xác nhận"}
                type={config.type}
                isLoading={isProcessing}
                onComplete={handleConfirm}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SwipeConfirmationContext.Provider>
  );
};

export function useSwipeConfirmation(): SwipeConfirmationContextType {
  const context = useContext(SwipeConfirmationContext);
  if (!context) {
    throw new Error("useSwipeConfirmation must be used within SwipeConfirmationProvider");
  }
  return context;
}
