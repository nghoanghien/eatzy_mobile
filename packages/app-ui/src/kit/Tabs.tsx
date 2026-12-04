import React, { useCallback, useEffect, useRef } from "react";
import { ScrollView, Text } from "react-native";
import { Pressable, type LucideIcon } from "@repo/ui";

interface TabsProps<T extends string> {
  tabs: readonly { id: T; label: string; icon: LucideIcon }[];
  value: T;
  onChange: (id: T) => void;
}

/** Parts of a long form, in a row that scrolls sideways. */
export function Tabs<T extends string>({ tabs, value, onChange }: TabsProps<T>) {
  const strip = useRef<ScrollView>(null);
  const places = useRef(new Map<T, { x: number; width: number }>());
  const sizes = useRef({ strip: 0, all: 0 });

  /** Brings a tab to the middle, as far as the row goes: on a phone the last ones start out of sight. */
  const reveal = useCallback((id: T, animated: boolean) => {
    const place = places.current.get(id);
    const { strip: width, all } = sizes.current;
    if (!place || !width || !all) return;
    const x = Math.min(place.x - (width - place.width) / 2, all - width);
    strip.current?.scrollTo({ x: Math.max(0, x), animated });
  }, []);
  useEffect(() => reveal(value, true), [reveal, value]);

  return (
    <ScrollView
      ref={strip}
      onLayout={({ nativeEvent }) => {
        sizes.current.strip = nativeEvent.layout.width;
        reveal(value, false);
      }}
      onContentSizeChange={(width) => {
        sizes.current.all = width;
        reveal(value, false);
      }}
      horizontal
      showsHorizontalScrollIndicator={false}
      // One tap is enough while somebody is typing
      keyboardShouldPersistTaps="handled"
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
            onLayout={({ nativeEvent: { layout } }) => {
              const isFirst = !places.current.has(id);
              places.current.set(id, { x: layout.x, width: layout.width });
              if (isFirst && id === value) reveal(id, false);
            }}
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
