import React from "react";
import {
  BottomSheetTextInput as GorhomBottomSheetTextInput,
} from "@gorhom/bottom-sheet";
import { TextInputProps, TextInput } from "react-native";
import { cn } from "../tailwind";

export interface SheetTextInputProps extends TextInputProps {
  className?: string;
}

export const SheetTextInput = React.forwardRef<TextInput, SheetTextInputProps>(
  ({ className, placeholderTextColor = "#71717A", ...props }, ref) => {
    return (
      <GorhomBottomSheetTextInput
        ref={ref as any}
        placeholderTextColor={placeholderTextColor}
        className={cn(
          "bg-dark-surface border border-dark-border text-white px-4 py-3 rounded-2xl text-base",
          className
        )}
        {...props}
      />
    );
  }
);

SheetTextInput.displayName = "SheetTextInput";

export default SheetTextInput;
