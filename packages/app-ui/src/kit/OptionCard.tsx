import React from "react";
import { Text, View } from "react-native";
import { Check, Pressable, haptic } from "@repo/ui";

interface OptionCardProps {
  title: string;
  /** What it means, in a few words. */
  note: string;
  isOn: boolean;
  /** One of several; `many` when each can be chosen by itself. */
  kind?: "one" | "many";
  disabled?: boolean;
  onPress: () => void;
}

/** Something to choose that needs a word of explanation. */
export const OptionCard = ({ title, note, isOn, kind = "one", disabled, onPress }: OptionCardProps) => (
  <Pressable
    onPress={() => {
      haptic.light();
      onPress();
    }}
    disabled={disabled}
    accessibilityRole={kind === "one" ? "radio" : "checkbox"}
    accessibilityLabel={`${title}: ${note}`}
    accessibilityState={{ checked: isOn, disabled }}
    className={`flex-row items-center gap-3 rounded-3xl border-2 bg-white px-5 py-3.5 active:scale-[0.98] ${
      isOn ? "border-lime-500" : "border-gray-100"
    }`}
  >
    <View className="flex-1">
      <Text className="text-[15px] font-bold text-[#1A1A1A]">{title}</Text>
      <Text className="mt-0.5 text-xs font-medium text-gray-500">{note}</Text>
    </View>
    <View
      className={`h-6 w-6 items-center justify-center ${kind === "one" ? "rounded-full" : "rounded-lg"} ${
        isOn ? "bg-lime-500" : "border-2 border-gray-200"
      }`}
    >
      {isOn ? <Check size={14} color="#FFFFFF" strokeWidth={3.5} /> : null}
    </View>
  </Pressable>
);
