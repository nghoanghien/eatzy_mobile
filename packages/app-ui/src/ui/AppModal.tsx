import React from "react";
import { View, type DimensionValue } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Overlay, OverlayBackdrop } from "@repo/ui";
import { BlurredBackdrop } from "./BlurredBackdrop";
import { SheetPanel } from "./SheetPanel";

interface AppModalProps {
  visible: boolean;
  /** From `useOverlayState`, so that the sheet moves at the tap. */
  name?: string;
  /** Lets the backdrop answer the tap before the sheet does, see `useItemSheet`. */
  backdropName?: string;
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
  /** System back button; defaults to `onClose`. */
  onRequestClose?: () => void;
  /** Close on backdrop press. Defaults to true. */
  dismissible?: boolean;
  /** The page behind it goes out of focus. */
  isBlurred?: boolean;
  /** Build it before it is opened, for sheets that take long to render. */
  keepMounted?: boolean;
}

/**
 * Light-surface modal primitive for the customer app. The web renders these as
 * fixed overlays (z-[8x]); on native the shared `Overlay` layer does the same.
 */
export function AppModal({
  visible,
  name,
  backdropName,
  onClose,
  children,
  variant = "sheet",
  height = "85%",
  className = "",
  dismissible = true,
  isBlurred = false,
  keepMounted = false,
  onRequestClose = onClose,
}: AppModalProps) {
  const insets = useSafeAreaInsets();

  return (
    <Overlay
      visible={visible}
      name={name}
      keepMounted={keepMounted}
      animationType={variant === "fullscreen" ? "slide" : "panel"}
      onRequestClose={onRequestClose}
    >
      {variant === "fullscreen" ? (
        <View className={`flex-1 bg-white ${className}`} style={{ paddingTop: insets.top }}>
          {children}
        </View>
      ) : (
        <View className="flex-1 justify-end">
          {isBlurred ? (
            <BlurredBackdrop name={backdropName} onPress={dismissible ? onClose : undefined} />
          ) : (
            <OverlayBackdrop name={backdropName} className="bg-black/40" onPress={dismissible ? onClose : undefined} />
          )}
          <SheetPanel damping={18} height={height} className={`bg-[#F8F9FA] ${className}`}>
            {children}
          </SheetPanel>
        </View>
      )}
    </Overlay>
  );
}
