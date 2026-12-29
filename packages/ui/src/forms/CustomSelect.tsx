import React, { useState } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Sheet, SheetList } from "../sheets";

export interface CustomSelectOption {
  label: string;
  value: string;
}

export interface CustomSelectProps {
  label: string;
  options: CustomSelectOption[];
  selectedValue?: string;
  onSelect: (value: string) => void;
  placeholder?: string;
  error?: string;
}

export const CustomSelect: React.FC<CustomSelectProps> = ({
  label,
  options,
  selectedValue,
  onSelect,
  placeholder = "Choose...",
  error,
}) => {
  const [open, setOpen] = useState(false);
  const selectedLabel = options.find((o) => o.value === selectedValue)?.label || placeholder;

  return (
    <View className="mb-4">
      <Text className="text-gray-300 text-sm font-medium mb-1.5 pl-1">{label}</Text>
      <TouchableOpacity
        accessibilityRole="combobox"
        accessibilityLabel={label}
        activeOpacity={0.8}
        onPress={() => setOpen(true)}
        className="bg-dark-card border border-dark-border px-4 py-3.5 rounded-2xl flex-row items-center justify-between"
      >
        <Text className={selectedValue ? "text-white text-base" : "text-gray-500 text-base"}>
          {selectedLabel}
        </Text>
        <Text className="text-gray-400 text-xs">▼</Text>
      </TouchableOpacity>
      {error && <Text className="text-red-400 text-xs mt-1 pl-1">{error}</Text>}

      <Sheet
        visible={open}
        onClose={() => setOpen(false)}
        title={label}
        snapPoints={["50%", "85%"]}
      >
        <SheetList
          data={options}
          keyExtractor={(item: CustomSelectOption) => item.value}
          estimatedItemSize={52}
          renderItem={({ item }: { item: CustomSelectOption }) => {
            const isSelected = item.value === selectedValue;
            return (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => {
                  onSelect(item.value);
                  setOpen(false);
                }}
                className="py-3.5 px-4 border-b border-dark-border/40 flex-row justify-between items-center"
              >
                <Text
                  className={
                    isSelected ? "text-lime-400 font-bold text-base" : "text-white text-base"
                  }
                >
                  {item.label}
                </Text>
                {isSelected && <Text className="text-lime-400 font-extrabold text-base">✓</Text>}
              </TouchableOpacity>
            );
          }}
        />
      </Sheet>
    </View>
  );
};
