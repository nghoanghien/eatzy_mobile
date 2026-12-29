import React from "react";
import { Text, View } from "react-native";
import { Pressable } from "@repo/ui";

export const STEPS = [-10, -1, 1, 10];

/** A few more or less without the keyboard. */
export const StockSteps = ({ value, onChange }: { value: number; onChange: (value: number) => void }) => (
  <View className="-mt-1 flex-row gap-2">
    {STEPS.map((step) => (
      <Pressable
        key={step}
        onPress={() => onChange(Math.max(0, value + step))}
        accessibilityRole="button"
        accessibilityLabel={`${step > 0 ? "Add" : "Take off"} ${Math.abs(step)}`}
        className={`h-11 flex-1 items-center justify-center rounded-2xl active:scale-95 ${step > 0 ? "bg-lime-100" : "bg-gray-100"}`}
      >
        <Text className={`text-sm font-bold ${step > 0 ? "text-lime-700" : "text-gray-600"}`}>
          {step > 0 ? `+${step}` : `−${-step}`}
        </Text>
      </Pressable>
    ))}
  </View>
);
