import React from "react";
import {
  BottomSheetScrollView as GorhomBottomSheetScrollView,
  BottomSheetScrollViewMethods,
} from "@gorhom/bottom-sheet";
import { ScrollViewProps, StyleProp, ViewStyle } from "react-native";
import { cn } from "../tailwind";

export interface SheetScrollViewProps extends ScrollViewProps {
  children: React.ReactNode;
  className?: string;
  contentContainerClassName?: string;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

export const SheetScrollView = React.forwardRef<
  BottomSheetScrollViewMethods,
  SheetScrollViewProps
>(({ children, className, contentContainerClassName, style, contentContainerStyle, ...props }, ref) => {
  return (
    <GorhomBottomSheetScrollView
      ref={ref}
      style={style}
      className={className}
      contentContainerStyle={contentContainerStyle}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      {...props}
    >
      {children}
    </GorhomBottomSheetScrollView>
  );
});

SheetScrollView.displayName = "SheetScrollView";

export default SheetScrollView;
