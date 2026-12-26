import React, { createContext, useContext, useState, useCallback, type ComponentType, type ReactNode } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { SwipeToConfirm } from "../primitives/SwipeToConfirm";
import { Dialog } from "../dialog";

export interface SwipeConfirmationConfig {
  title: string;
  description: string;
  confirmText?: string;
  /** What it is about to cost, set in large type by the sheets that know it. */
  amount?: string;
  onConfirm: () => void | Promise<void>;
  type?: "warning" | "success" | "danger";
}

export interface SwipeConfirmationSheetProps {
  isOpen: boolean;
  isProcessing: boolean;
  config: SwipeConfirmationConfig;
  onClose: () => void;
  onConfirm: () => void;
}

interface SwipeConfirmationProviderProps {
  children: ReactNode;
  /** Replaces the default dialog, for an app with its own look. */
  Sheet?: ComponentType<SwipeConfirmationSheetProps>;
  /** Shortest time the "processing" state stays on screen. */
  minProcessingMs?: number;
}

export interface SwipeConfirmationContextType {
  confirm: (config: SwipeConfirmationConfig) => void;
  abort: () => void;
}

const SwipeConfirmationContext = createContext<SwipeConfirmationContextType | undefined>(undefined);

export const SwipeConfirmationProvider: React.FC<SwipeConfirmationProviderProps> = ({
  children,
  Sheet,
  minProcessingMs = 0,
}) => {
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
      if (minProcessingMs > 0) await new Promise((resolve) => setTimeout(resolve, minProcessingMs));
      await config.onConfirm();
    } finally {
      setIsProcessing(false);
      setIsOpen(false);
    }
  };

  return (
    <SwipeConfirmationContext.Provider value={{ confirm, abort }}>
      {children}
      {Sheet ? (
        <Sheet isOpen={isOpen} isProcessing={isProcessing} config={config} onClose={abort} onConfirm={handleConfirm} />
      ) : (
        <Dialog
          visible={isOpen}
          onClose={abort}
          title={config.title}
          description={config.description}
          dismissible={!isProcessing}
        >
          <View className="mt-2">
            <SwipeToConfirm
              text={config.confirmText || "Quẹt để xác nhận"}
              type={config.type}
              isLoading={isProcessing}
              onComplete={handleConfirm}
            />
          </View>
        </Dialog>
      )}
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
