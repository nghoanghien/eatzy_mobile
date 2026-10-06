import React from "react";
import { View, StyleProp, ViewStyle } from "react-native";
import { KeyboardStickyView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { cn } from "../tailwind";

export interface StickyComposerProps {
  children: React.ReactNode;
  /**
   * Action bar or quick chips positioned directly above the input box.
   * Renders inside the sticky container so it never gets covered by the keyboard.
   */
  headerAction?: React.ReactNode;
  className?: string;
  style?: StyleProp<ViewStyle>;
  contentClassName?: string;
  contentStyle?: StyleProp<ViewStyle>;
  /**
   * Additional opened offset (px) to fine-tune spacing above the keyboard.
   * Defaults to 0.
   */
  additionalOpenedOffset?: number;
  /**
   * Whether to add safe area bottom inset when the keyboard is closed.
   * Defaults to true.
   */
  includeSafeBottom?: boolean;
  enabled?: boolean;
  testID?: string;
}

/**
 * StickyComposer
 *
 * Bottom-docked sticky container powered by KeyboardStickyView.
 * Elegantly handles safe area bottom insets:
 * - When keyboard is closed: pads bottom with safeAreaInsets.bottom (avoids iOS home bar).
 * - When keyboard is opened: offset={ opened: safeBottom } cancels out the inner padding,
 *   resting flush against the top edge of the keyboard with ZERO unsightly gaps.
 */
export const StickyComposer: React.FC<StickyComposerProps> = ({
  children,
  headerAction,
  className,
  style,
  contentClassName,
  contentStyle,
  additionalOpenedOffset = 0,
  includeSafeBottom = true,
  enabled = true,
  testID,
}) => {
  const insets = useSafeAreaInsets();
  const safeBottom = includeSafeBottom ? insets.bottom : 0;

  // When keyboard is closed, translation is 0 (closed: 0), view sits at the bottom with safeBottom padding.
  // When keyboard opens, translateY = -keyboardHeight + opened.
  // Setting opened to safeBottom + additionalOpenedOffset moves the view DOWN by safeBottom relative to keyboard top,
  // perfectly canceling out the safeBottom padding inside the view so the input rests flush on the keyboard!
  const offset = React.useMemo(
    () => ({
      closed: 0,
      opened: safeBottom + additionalOpenedOffset,
    }),
    [safeBottom, additionalOpenedOffset]
  );

  return (
    <KeyboardStickyView
      offset={offset}
      enabled={enabled}
      testID={testID}
      style={style}
    >
      <View
        className={cn(
          "w-full bg-dark-card border-t border-dark-border/80 shadow-2xl",
          className
        )}
        style={{ paddingBottom: safeBottom }}
      >
        {headerAction ? (
          <View className="border-b border-dark-border/40">{headerAction}</View>
        ) : null}
        <View className={cn("px-4 py-2.5", contentClassName)} style={contentStyle}>
          {children}
        </View>
      </View>
    </KeyboardStickyView>
  );
};

StickyComposer.displayName = "StickyComposer";

export default StickyComposer;
