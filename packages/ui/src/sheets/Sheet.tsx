import React, { useRef, useEffect, useCallback, useMemo } from "react";
import {
  BackHandler,
  useWindowDimensions,
  StyleProp,
  ViewStyle,
  Platform,
} from "react-native";
import {
  BottomSheetModal,
  BottomSheetBackdrop,
  BottomSheetBackdropProps,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import { SheetHeader } from "./SheetHeader";
import { SheetScrollView } from "./SheetScrollView";

export interface SheetProps {
  /**
   * Controls presentation state. Declarative API matching standard React Native Modal.
   */
  visible: boolean;
  /**
   * Callback fired when user initiates dismissal (drag down, backdrop tap, Android back button).
   */
  onClose: () => void;
  /**
   * Optional callback fired when sheet dismissal animation completes.
   */
  onDismissed?: () => void;
  /**
   * Optional title rendered in default SheetHeader.
   */
  title?: string;
  /**
   * Optional subtitle rendered in default SheetHeader.
   */
  subtitle?: string;
  /**
   * Optional action button or element placed on the right of header.
   */
  headerRight?: React.ReactNode;
  /**
   * Sheet content.
   */
  children: React.ReactNode;
  /**
   * Whether to wrap children in a gesture-compatible SheetScrollView. Defaults to false.
   */
  scrollable?: boolean;
  /**
   * Whether sheet can be dismissed via drag down, backdrop tap, or Back button.
   * Defaults to true.
   */
  dismissible?: boolean;
  /**
   * Snap points array, e.g. ['40%', '85%'].
   * If omitted, sheet defaults to dynamic sizing based on content.
   */
  snapPoints?: (string | number)[];
  /**
   * Whether dynamic sizing is enabled. Defaults to true when snapPoints is omitted.
   */
  enableDynamicSizing?: boolean;
  /**
   * Fixed action footer pinned at sheet bottom.
   */
  footer?: React.ReactNode;
  /**
   * Custom maximum width (useful for tablets/landscape).
   * Automatically defaults to 600px on tablet screens.
   */
  maxWidth?: number;
  /**
   * Keyboard interaction behavior.
   */
  keyboardBehavior?: "interactive" | "extend" | "fillParent";
  keyboardBlurBehavior?: "none" | "restore";
  android_keyboardInputMode?: "adjustResize" | "adjustPan";
  /**
   * Accessibility label for screen readers.
   */
  accessibilityLabel?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
  backgroundStyle?: StyleProp<ViewStyle>;
  handleStyle?: StyleProp<ViewStyle>;
  handleIndicatorStyle?: StyleProp<ViewStyle>;
}

export const Sheet: React.FC<SheetProps> = ({
  visible,
  onClose,
  onDismissed,
  title,
  subtitle,
  headerRight,
  children,
  scrollable = false,
  dismissible = true,
  snapPoints,
  enableDynamicSizing,
  footer,
  maxWidth,
  keyboardBehavior = "interactive",
  keyboardBlurBehavior = "none",
  android_keyboardInputMode = "adjustResize",
  accessibilityLabel,
  testID,
  style,
  backgroundStyle,
  handleStyle,
  handleIndicatorStyle,
}) => {
  const sheetModalRef = useRef<BottomSheetModal>(null);
  const isPresentedRef = useRef<boolean>(false);
  const { width: windowWidth } = useWindowDimensions();

  // Tablet responsive constraint: Cap width on large screens (e.g. restaurant tablets)
  const isTablet = windowWidth >= 768;
  const resolvedMaxWidth = maxWidth || (isTablet ? 600 : undefined);

  // Dynamic sizing vs Snap points
  const dynamicSizingEnabled =
    enableDynamicSizing !== undefined ? enableDynamicSizing : !snapPoints;
  const memoizedSnapPoints = useMemo(
    () => (dynamicSizingEnabled ? undefined : snapPoints),
    [dynamicSizingEnabled, snapPoints]
  );

  // Synchronize visible prop with BottomSheetModal imperative present/dismiss
  useEffect(() => {
    if (visible) {
      if (!isPresentedRef.current) {
        sheetModalRef.current?.present();
        isPresentedRef.current = true;
      }
    } else {
      if (isPresentedRef.current) {
        sheetModalRef.current?.dismiss();
        isPresentedRef.current = false;
      }
    }
  }, [visible]);

  // Clean up sheet on unmount to prevent ghost sheets across navigation transitions
  useEffect(() => {
    return () => {
      if (isPresentedRef.current) {
        sheetModalRef.current?.dismiss();
        isPresentedRef.current = false;
      }
    };
  }, []);

  // Android Back Button interceptor
  useEffect(() => {
    if (Platform.OS !== "android" || !visible) return;

    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (isPresentedRef.current) {
          if (dismissible) {
            onClose();
          }
          // Consume back press event so router does not navigate back prematurely
          return true;
        }
        return false;
      }
    );

    return () => backHandler.remove();
  }, [visible, dismissible, onClose]);

  const handleDismiss = useCallback(() => {
    isPresentedRef.current = false;
    onDismissed?.();
    if (visible) {
      onClose();
    }
  }, [visible, onClose, onDismissed]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        pressBehavior={dismissible ? "close" : "none"}
        opacity={0.7}
      />
    ),
    [dismissible]
  );

  const containerStyle = useMemo<StyleProp<ViewStyle>>(() => {
    if (!resolvedMaxWidth) return style;
    return [
      {
        alignSelf: "center",
        width: "100%",
        maxWidth: resolvedMaxWidth,
      },
      style,
    ];
  }, [resolvedMaxWidth, style]);

  return (
    <BottomSheetModal
      ref={sheetModalRef}
      snapPoints={memoizedSnapPoints}
      enableDynamicSizing={dynamicSizingEnabled}
      enablePanDownToClose={dismissible}
      backdropComponent={renderBackdrop}
      onDismiss={handleDismiss}
      keyboardBehavior={keyboardBehavior}
      keyboardBlurBehavior={keyboardBlurBehavior}
      android_keyboardInputMode={android_keyboardInputMode}
      accessibilityViewIsModal={true}
      accessibilityLabel={accessibilityLabel || title || "Bảng trượt"}
      handleIndicatorStyle={
        handleIndicatorStyle || {
          backgroundColor: "#4B5563",
          width: 44,
          height: 5,
          borderRadius: 9999,
        }
      }
      handleStyle={
        handleStyle || {
          backgroundColor: "#1A1D24",
          borderTopLeftRadius: 32,
          borderTopRightRadius: 32,
          paddingTop: 10,
          paddingBottom: 6,
        }
      }
      backgroundStyle={
        backgroundStyle || {
          backgroundColor: "#1A1D24",
          borderTopLeftRadius: 32,
          borderTopRightRadius: 32,
          borderWidth: 1,
          borderColor: "#2A2E39",
        }
      }
      style={containerStyle}
    >
      {(title || subtitle || headerRight) && (
        <SheetHeader
          title={title}
          subtitle={subtitle}
          onClose={onClose}
          showCloseButton={dismissible}
          rightAction={headerRight}
        />
      )}

      {scrollable ? (
        <SheetScrollView testID={testID}>{children}</SheetScrollView>
      ) : (
        <BottomSheetView testID={testID}>{children}</BottomSheetView>
      )}

      {footer}
    </BottomSheetModal>
  );
};

export default Sheet;
