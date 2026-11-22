import React from "react";
import { Text, View } from "react-native";
import { ChevronLeft, ChevronRight, Pressable, type LucideIcon } from "@repo/ui";

interface PagerProps {
  /** Counted from 0. */
  page: number;
  pages: number;
  onChange: (page: number) => void;
  isBusy?: boolean;
}

/** Nothing when there is only one page. */
export function Pager({ page, pages, onChange, isBusy }: PagerProps) {
  if (pages <= 1) return null;
  const button = (Icon: LucideIcon, target: number, label: string) => {
    const isOff = isBusy || target < 0 || target >= pages;
    return (
      <Pressable
        onPress={() => onChange(target)}
        disabled={isOff}
        accessibilityRole="button"
        accessibilityLabel={label}
        className="h-11 w-11 items-center justify-center rounded-2xl bg-gray-100 active:scale-90"
        style={isOff ? { opacity: 0.4 } : undefined}
      >
        <Icon size={18} color="#1A1A1A" strokeWidth={2.5} />
      </Pressable>
    );
  };
  return (
    <View className="mt-4 flex-row items-center justify-center gap-4">
      {button(ChevronLeft, page - 1, "Previous page")}
      <Text className="text-sm font-bold text-gray-600">
        {page + 1} / {pages}
      </Text>
      {button(ChevronRight, page + 1, "Next page")}
    </View>
  );
}
