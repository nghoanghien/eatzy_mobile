import React from "react";
import { Modal, Pressable, StyleSheet, View, type DimensionValue } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MotiView } from "@repo/ui";

interface AppModalProps {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /**
   * `sheet`: rounded bottom sheet over a dimmed backdrop (default, mirrors web modals on mobile).
   * `fullscreen`: edge-to-edge page-like modal.
   */
  variant?: "sheet" | "fullscreen";
  /** Sheet height (only for `sheet`). Defaults to 85%. */
  height?: DimensionValue;
  /** Tailwind classes for the surface. */
  className?: string;
  /** Close on backdrop press. Defaults to true. */
  dismissible?: boolean;
}

/**
 * Light-surface modal primitive for the customer app. The web renders these as
 * fixed overlays (z-[8x]); on native we use the RN `Modal` so they sit above the tab shell.
 */
export function AppModal({
  visible,
  onClose,
  children,
  variant = "sheet",
  height = "85%",
  className = "",
  dismissible = true,
}: AppModalProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType={variant === "fullscreen" ? "slide" : "fade"}
      onRequestClose={onClose}
      statusBarTranslucent
     
    >
      {variant === "fullscreen" ? (
        <View className={`flex-1 bg-white ${className}`} style={{ paddingTop: insets.top }}>
          {children}
        </View>
      ) : (
        <View className="flex-1 justify-end">
          <Pressable style={StyleSheet.absoluteFill} className="bg-black/40" onPress={dismissible ? onClose : undefined} />
          <MotiView
            from={{ translateY: 600 }}
            animate={{ translateY: 0 }}
            transition={{ type: "spring", damping: 20, stiffness: 120 }}
            className={`bg-[#F8F9FA] rounded-t-[40px] overflow-hidden ${className}`}
            style={{ height, paddingBottom: insets.bottom }}
          >
            {children}
          </MotiView>
        </View>
      )}
    </Modal>
  );
}
