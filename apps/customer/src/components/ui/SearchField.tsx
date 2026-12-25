import React, { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Search, X } from "@repo/ui";

interface SearchFieldProps {
  value: string;
  onChangeText: (text: string) => void;
  onSubmit: () => void;
  onClear: () => void;
  placeholder: string;
  /** Thin line between the icon and the text. */
  hasDivider?: boolean;
  /** Strength of the soft inner shadow. */
  inset?: number;
}

/** Big rounded search box of the Favorites, History and Reviews pages. */
export function SearchField({
  value,
  onChangeText,
  onSubmit,
  onClear,
  placeholder,
  hasDivider = false,
  inset = 0.09,
}: SearchFieldProps) {
  const [isFocused, setIsFocused] = useState(false);
  return (
    // The shadow goes on the box: Android draws no inner shadow on a text input
    <View
      className={`h-16 justify-center rounded-3xl border-2 bg-slate-50 overflow-hidden ${isFocused ? "border-primary/20" : "border-white"}`}
      style={{ boxShadow: `inset 0 0 20px rgba(0,0,0,${inset})` }}
    >
      <View pointerEvents="none" className="absolute left-[18px] flex-row items-center gap-3">
        <Search size={20} color={isFocused ? "#78C841" : "#9CA3AF"} />
        {hasDivider && <View className="w-px h-4 bg-gray-200" />}
      </View>
      {/* Android wraps a long native placeholder on two lines, the web cuts it off at the edge */}
      {!value && (
        <View pointerEvents="none" className="absolute left-14 right-12 overflow-hidden">
          <Text className="w-[500px] text-lg font-bold font-anton text-gray-300">{placeholder}</Text>
        </View>
      )}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        returnKeyType="search"
        accessibilityLabel={placeholder}
        className="h-full pl-14 pr-12 text-lg font-bold font-anton text-gray-900"
      />
      {value ? (
        <Pressable
          onPress={onClear}
          accessibilityLabel="Clear"
          className="absolute right-3 w-8 h-8 rounded-xl bg-gray-200 items-center justify-center active:bg-gray-300"
        >
          <X size={16} color="#4B5563" />
        </Pressable>
      ) : null}
    </View>
  );
}
