import React from "react";
import { View, Text, TouchableOpacity } from "react-native";

export interface NumberInputProps {
  value: number;
  onChange: (val: number) => void;
  min?: number;
  max?: number;
  step?: number;
}

export const NumberInput: React.FC<NumberInputProps> = ({
  value,
  onChange,
  min = 0,
  max = 999,
  step = 1,
}) => {
  return (
    <View className="flex-row items-center bg-dark-card border border-dark-border rounded-full p-1">
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Decrease"
        activeOpacity={0.7}
        onPress={() => onChange(Math.max(min, value - step))}
        className="w-8 h-8 rounded-full bg-dark-border items-center justify-center"
      >
        <Text className="text-white font-bold text-base">-</Text>
      </TouchableOpacity>
      <Text className="text-white font-semibold text-sm px-3 min-w-[32px] text-center">
        {value}
      </Text>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Increase"
        activeOpacity={0.7}
        onPress={() => onChange(Math.min(max, value + step))}
        className="w-8 h-8 rounded-full bg-lime-500 items-center justify-center"
      >
        <Text className="text-black font-bold text-base">+</Text>
      </TouchableOpacity>
    </View>
  );
};
