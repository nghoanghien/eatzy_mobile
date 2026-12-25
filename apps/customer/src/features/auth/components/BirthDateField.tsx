import React, { useRef, useState } from "react";
import { Keyboard, Text, View } from "react-native";
import { Calendar, Pressable } from "@repo/ui";
import { DatePickerPopover, parseDate, type Anchor } from "@/components/ui/DatePickerPopover";
import { CapsuleBadge, FieldError } from "./AuthParts";

interface BirthDateFieldProps {
  /** `YYYY-MM-DD`, empty when not chosen */
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

export function BirthDateField({ value, onChange, error }: BirthDateFieldProps) {
  const ref = useRef<View>(null);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const date = parseDate(value);

  const open = () => {
    const measure = () => ref.current?.measureInWindow((x, y, width, height) => setAnchor({ x, y, width, height }));
    if (!Keyboard.isVisible()) return measure();
    // The sheet moves down with the keyboard, so wait until it has settled
    const sub = Keyboard.addListener("keyboardDidHide", () => {
      sub.remove();
      setTimeout(measure, 60);
    });
    Keyboard.dismiss();
  };

  return (
    <View className="gap-2">
      <Pressable
        ref={ref}
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel="Birth date"
        className={`h-[60px] rounded-full border justify-center pl-16 pr-4 ${
          anchor ? "bg-white" : "bg-gray-100"
        } ${error ? "border-red-500/20" : anchor ? "border-gray-100" : "border-transparent"}`}
      >
        <CapsuleBadge size={46}>
          <Calendar size={16} color="#9CA3AF" strokeWidth={3} />
        </CapsuleBadge>
        <Text className={`text-base ${date ? "font-bold text-gray-900" : "font-medium italic text-gray-300"}`}>
          {date
            ? `${String(date.day).padStart(2, "0")}/${String(date.month + 1).padStart(2, "0")}/${date.year}`
            : "birth date (optional)"}
        </Text>
      </Pressable>
      <FieldError>{error}</FieldError>
      <DatePickerPopover anchor={anchor} value={value} onChange={onChange} onClose={() => setAnchor(null)} />
    </View>
  );
}
