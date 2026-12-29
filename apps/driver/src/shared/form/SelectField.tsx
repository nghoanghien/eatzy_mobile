import React, { useMemo, useState } from "react";
import { FlatList, Keyboard, Text, TextInput, View } from "react-native";
import { AppModal } from "@repo/app-ui";
import { Labelled, SheetHeader } from "@repo/app-ui/kit";
import { Check, ChevronDown, Pressable, Search, useOverlayState } from "@repo/ui";

/** Without the accents, so that `da nang` finds Đà Nẵng. */
const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase();

interface SelectFieldProps {
  label: string;
  value: string;
  options: readonly string[];
  placeholder: string;
  onChange: (value: string) => void;
  isRequired?: boolean;
  error?: string;
}

/** One out of many: they open in a sheet, with a search above them when there are more than fit. */
export function SelectField({ label, value, options, placeholder, onChange, isRequired, error }: SelectFieldProps) {
  const sheet = useOverlayState();
  const [text, setText] = useState("");
  const shown = useMemo(() => options.filter((option) => plain(option).includes(plain(text.trim()))), [options, text]);
  const close = () => sheet.setIsOpen(false);
  const open = () => {
    Keyboard.dismiss();
    setText("");
    sheet.setIsOpen(true);
  };

  return (
    <Labelled label={label} isRequired={isRequired} error={error}>
      <Pressable
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value || placeholder}`}
        className={`h-14 flex-row items-center gap-3 rounded-3xl border bg-gray-50 px-5 active:scale-[0.98] ${
          error ? "border-red-300" : "border-gray-100"
        }`}
      >
        <Text
          numberOfLines={1}
          className={`flex-1 text-[15px] font-bold ${value ? "text-[#1A1A1A]" : "text-gray-400"}`}
        >
          {value || placeholder}
        </Text>
        <ChevronDown size={18} color="#9CA3AF" />
      </Pressable>
      <AppModal visible={sheet.isOpen} name={sheet.name} onClose={close} height={options.length > 12 ? "85%" : "50%"}>
        <SheetHeader title={label} onClose={close} />
        {options.length > 12 ? (
          <View className="mx-4 mb-2 mt-4 h-12 flex-row items-center gap-3 rounded-2xl border border-gray-100 bg-white px-4">
            <Search size={17} color="#9CA3AF" strokeWidth={2.4} />
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Search"
              placeholderTextColor="#9CA3AF"
              autoCorrect={false}
              accessibilityLabel={`Search ${label}`}
              className="h-full flex-1 text-[15px] font-semibold tracking-tight text-[#1A1A1A]"
            />
          </View>
        ) : null}
        <FlatList
          data={shown}
          keyExtractor={(option) => option}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24 }}
          renderItem={({ item }) => {
            const isOn = item === value;
            return (
              <Pressable
                onPress={() => {
                  close();
                  onChange(item);
                }}
                accessibilityRole="menuitem"
                accessibilityState={{ selected: isOn }}
                className={`h-[52px] flex-row items-center rounded-3xl px-4 ${isOn ? "bg-lime-50" : "active:bg-gray-100"}`}
              >
                <Text className={`flex-1 text-[15px] font-bold ${isOn ? "text-lime-700" : "text-[#1A1A1A]"}`}>
                  {item}
                </Text>
                {isOn ? <Check size={18} color="#65A30D" strokeWidth={3} /> : null}
              </Pressable>
            );
          }}
        />
      </AppModal>
    </Labelled>
  );
}
