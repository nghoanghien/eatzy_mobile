import React, { createContext, useContext, useMemo, useState, useCallback, type ComponentType, type ReactNode } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { SwipeToConfirm } from "../primitives/SwipeToConfirm";
import { Dialog } from "../dialog";
import { tellOverlay } from "../overlay";

/** Names for the overlay of a `Sheet`: it and its backdrop then answer the tap itself, before React has rendered. */
export const CONFIRM_OVERLAY = "swipe-confirm";
export const CONFIRM_BACKDROP = "swipe-confirm-backdrop";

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
    // The words of the last question are gone before the sheet has come far enough up to read them
    tellOverlay(CONFIRM_BACKDROP, true);
    tellOverlay(CONFIRM_OVERLAY, true);
    setConfig(newConfig);
    setIsOpen(true);
    setIsProcessing(false);
  }, []);

  const abort = useCallback(() => {
    tellOverlay(CONFIRM_BACKDROP, false);
    tellOverlay(CONFIRM_OVERLAY, false);
    setIsProcessing(false);
    setIsOpen(false);
  }, []);

  const handleConfirm = async () => {
    setIsProcessing(true);
    try {
      if (minProcessingMs > 0) await new Promise((resolve) => setTimeout(resolve, minProcessingMs));
      await config.onConfirm();
    } finally {
      abort();
    }
  };

  // The same object each time: otherwise every page that can ask something renders whenever one of them does
  const context = useMemo(() => ({ confirm, abort }), [abort, confirm]);

  return (
    <SwipeConfirmationContext.Provider value={context}>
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
