import React, { useState } from "react";
import { Animated, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Search, X } from "@repo/ui";
import { FocusRing, useFade } from "./FocusRing";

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
  /** Lower, for a row with buttons next to it. */
  isBar?: boolean;
}

/** Big rounded search box of the Favorites, History and Reviews pages, and of every header on a tablet. */
export function SearchField({
  value,
  onChangeText,
  onSubmit,
  onClear,
  placeholder,
  hasDivider = false,
  inset = 0.09,
  isBar = false,
}: SearchFieldProps) {
  const [isFocused, setIsFocused] = useState(false);
  const size = isBar ? "text-base" : "text-lg";
  return (
    <View>
      <FocusRing isFocused={isFocused} radius={isBar ? 20 : 24} />
      {/* The shadow goes on the box: Android draws no inner shadow on a text input */}
      <View
        // The shadow is slow to draw, and this stays on screen while a list scrolls below it
        renderToHardwareTextureAndroid
        className={`${isBar ? "h-12 rounded-[20px]" : "h-16 rounded-3xl"} justify-center border-2 border-white bg-slate-50 overflow-hidden`}
        style={{ boxShadow: `inset 0 0 20px rgba(0,0,0,${inset})` }}
      >
        <View pointerEvents="none" className="absolute left-[18px] flex-row items-center gap-3">
          <SearchIcon isFocused={isFocused} />
          {hasDivider && <View className="w-px h-4 bg-gray-200" />}
        </View>
        {/* Android wraps a long native placeholder on two lines, the web cuts it off at the edge */}
        {!value && (
          <View pointerEvents="none" className="absolute left-14 right-12 overflow-hidden">
            <Text className={`w-[500px] ${size} font-bold font-anton text-gray-300`}>{placeholder}</Text>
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
          className={`h-full py-0 pl-14 pr-12 ${size} font-bold font-anton text-gray-900`}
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
    </View>
  );
}

/** Turns green with the focus. */
export function SearchIcon({ isFocused, size = 20 }: { isFocused: boolean; size?: number }) {
  const opacity = useFade(isFocused);
  return (
    <View>
      <Search size={size} color="#9CA3AF" />
      <Animated.View style={[StyleSheet.absoluteFill, { opacity }]}>
        <Search size={size} color="#78C841" />
      </Animated.View>
    </View>
  );
}
