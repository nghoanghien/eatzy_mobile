import React from "react";
import { View, StyleProp, ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { cn } from "../tailwind";

export interface SheetFooterProps {
  children: React.ReactNode;
  className?: string;
  style?: StyleProp<ViewStyle>;
  includeSafeBottom?: boolean;
}

export const SheetFooter: React.FC<SheetFooterProps> = ({
  children,
  className,
  style,
  includeSafeBottom = true,
}) => {
  const insets = useSafeAreaInsets();
  const bottomPadding = includeSafeBottom ? Math.max(insets.bottom, 16) : 16;

  return (
    <View
      className={cn(
        "p-4 border-t border-dark-border/80 bg-dark-card/95",
        className
      )}
      style={[{ paddingBottom: bottomPadding }, style]}
    >
      {children}
    </View>
  );
};

export default SheetFooter;
