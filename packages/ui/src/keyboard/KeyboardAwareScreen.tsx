import React from "react";
import { View, StyleProp, ViewStyle, Platform } from "react-native";
import {
  KeyboardAwareScrollView,
  KeyboardAwareScrollViewProps,
  KeyboardAwareScrollViewRef,
} from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { cn } from "../tailwind";

export interface KeyboardAwareScreenProps
  extends Omit<KeyboardAwareScrollViewProps, "contentContainerStyle"> {
  children: React.ReactNode;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  bottomOffset?: number;
  keyboardShouldPersistTaps?: "handled" | "always" | "never";
  keyboardDismissMode?: "none" | "interactive" | "on-drag";
  safeBottom?: boolean;
  className?: string;
  contentContainerClassName?: string;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

/**
 * KeyboardAwareScreen
 *
 * High performance form screen wrapper using react-native-keyboard-controller.
 * Automatically scrolls active inputs into view with customizable offsets,
 * respects safe area bottom insets, and dismisses smoothly on drag or tap.
 */
export const KeyboardAwareScreen = React.forwardRef<
  KeyboardAwareScrollViewRef,
  KeyboardAwareScreenProps
>(
  (
    {
      children,
      header,
      footer,
      bottomOffset = 32,
      keyboardShouldPersistTaps = "handled",
      keyboardDismissMode = Platform.OS === "ios" ? "interactive" : "on-drag",
      safeBottom = true,
      className,
      contentContainerClassName,
      style,
      contentContainerStyle,
      showsVerticalScrollIndicator = false,
      ...props
    },
    ref
  ) => {
    const insets = useSafeAreaInsets();
    const resolvedBottomPadding = safeBottom ? Math.max(insets.bottom, 16) : 0;

    return (
      <View className={cn("flex-1", className)} style={style}>
        {header}
        <KeyboardAwareScrollView
          ref={ref}
          bottomOffset={bottomOffset}
          keyboardShouldPersistTaps={keyboardShouldPersistTaps}
          keyboardDismissMode={keyboardDismissMode}
          showsVerticalScrollIndicator={showsVerticalScrollIndicator}
          contentContainerStyle={[
            { flexGrow: 1, paddingBottom: resolvedBottomPadding },
            contentContainerStyle,
          ]}
          {...props}
        >
          {children}
        </KeyboardAwareScrollView>
        {footer}
      </View>
    );
  }
);

KeyboardAwareScreen.displayName = "KeyboardAwareScreen";

export default KeyboardAwareScreen;
