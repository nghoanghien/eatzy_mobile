import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Pressable, type LucideIcon } from "@repo/ui";

export interface HeaderAction {
  icon: LucideIcon;
  label: string;
  /** On the button of a tablet, when the label is too long for it. */
  text?: string;
  onPress: () => void;
  /** Green instead of gray: the main thing to do on this page. */
  isMain?: boolean;
}

/** A button of the header with its name on it. */
export function WideButton({
  icon: Icon,
  label,
  text = label,
  onPress,
  isMain,
  count = 0,
}: HeaderAction & { count?: number }) {
  const isOn = isMain || count > 0;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? `${label}, ${count} in use` : label}
      hitSlop={4}
      className={`h-12 flex-row items-center gap-2 rounded-[20px] border-2 pl-3.5 pr-4 active:scale-95 ${
        isOn ? "border-lime-400 bg-lime-500" : "border-white bg-[#EAECEF]"
      }`}
      style={isOn ? styles.buttonOn : styles.wideButton}
    >
      <Icon size={18} strokeWidth={2.7} color={isOn ? "#FFFFFF" : "#6B7280"} />
      <Text className={`text-[13px] font-bold tracking-tight ${isOn ? "text-white" : "text-gray-600"}`}>{text}</Text>
      {count > 0 ? (
        <View className="h-5 min-w-[20px] items-center justify-center rounded-full bg-white px-1">
          <Text className="text-[11px] font-bold leading-[14px] text-lime-700">{count}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wideButton: { boxShadow: "0 1px 3px rgba(0,0,0,0.08)" },
  buttonOn: { boxShadow: "0 4px 6px -1px rgba(132,204,22,0.3), 0 2px 4px -2px rgba(132,204,22,0.3)" },
});
