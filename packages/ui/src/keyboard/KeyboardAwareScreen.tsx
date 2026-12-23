import React from "react";
import {
  View,
  ScrollView,
  StyleProp,
  ViewStyle,
  Platform,
} from "react-native";
import type {
  KeyboardAwareScrollViewProps,
  KeyboardAwareScrollViewRef,
} from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { cn } from "../tailwind";
import { isExpoGo } from "./KeyboardProvider";
import { KeyboardRoom, hasKeyboardRoom } from "./KeyboardRoom";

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
 * Form screen wrapper: scrolls the field in use into view above the keyboard, respects the safe area below and
 * dismisses the keyboard on drag. On Android a view of our own does it (see `KeyboardRoom`): with the scroll view of
 * react-native-keyboard-controller, every form that was built, open or not, took part in each frame of the keyboard.
 * Falls back to standard ScrollView in Expo Go.
 */
export const KeyboardAwareScreen = React.forwardRef<
  any,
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

    if (isExpoGo) {
      return (
        <View className={cn("flex-1", className)} style={style}>
          {header}
          <ScrollView
            ref={ref}
            keyboardShouldPersistTaps={keyboardShouldPersistTaps}
            keyboardDismissMode={keyboardDismissMode}
            showsVerticalScrollIndicator={showsVerticalScrollIndicator}
            contentContainerStyle={[
              { flexGrow: 1, paddingBottom: resolvedBottomPadding },
              contentContainerStyle,
            ]}
          >
            {children}
          </ScrollView>
          {footer}
        </View>
      );
    }

    if (hasKeyboardRoom()) {
      return (
        <View className={cn("flex-1", className)} style={style}>
          {header}
          <KeyboardRoom margin={bottomOffset}>
            <ScrollView
              ref={ref}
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
            </ScrollView>
          </KeyboardRoom>
          {footer}
        </View>
      );
    }

    const {
      KeyboardAwareScrollView,
    } = require("react-native-keyboard-controller");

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
