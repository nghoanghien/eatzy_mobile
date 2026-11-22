import React from "react";
import { ScrollView, Text } from "react-native";
import { Pressable, type LucideIcon } from "@repo/ui";

interface TabsProps<T extends string> {
  tabs: readonly { id: T; label: string; icon: LucideIcon }[];
  value: T;
  onChange: (id: T) => void;
}

/** Parts of a long form, in a row that scrolls sideways. */
export function Tabs<T extends string>({ tabs, value, onChange }: TabsProps<T>) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      // From edge to edge of the sheet
      className="-mx-4 grow-0"
      contentContainerClassName="gap-2 px-4"
      accessibilityRole="tablist"
    >
      {tabs.map(({ id, label, icon: Icon }) => {
        const isOn = id === value;
        return (
          <Pressable
            key={id}
            onPress={() => onChange(id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isOn }}
            className={`h-12 flex-row items-center gap-2 rounded-2xl px-4 active:scale-95 ${
              isOn ? "bg-[#1A1A1A]" : "bg-white"
            }`}
          >
            <Icon size={16} color={isOn ? "#A3E635" : "#6B7280"} strokeWidth={2.4} />
            <Text className={`text-[13px] font-bold ${isOn ? "text-white" : "text-gray-600"}`}>{label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
