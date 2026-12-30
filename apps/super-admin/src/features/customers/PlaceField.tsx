import React, { useMemo, useState } from "react";
import { FlatList, Text, TextInput, View } from "react-native";
import { AppModal } from "@repo/app-ui";
import { Check, ChevronDown, Pressable, Search, VN_PROVINCES, X, useOverlayState } from "@repo/ui";
import { Labelled } from "@repo/app-ui/kit";

/** Without accents and capitals, so that "ha noi" finds "Hà Nội". */
const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase();

/** From the start of a word: "ha" is in every "Thành phố". */
const hasWord = (name: string, text: string) => ` ${plain(name)}`.includes(` ${plain(text.trim())}`);

interface PlaceFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

/** The province or city. A place that was saved before the list was renewed stays until another one is chosen. */
export function PlaceField({ label, value, onChange }: PlaceFieldProps) {
  const isOld = !!value && !VN_PROVINCES.includes(value);
  return (
    <Labelled label={label} hint={isOld ? `Saved: ${value}` : value ? undefined : "No hometown yet"}>
      <PlacePicker title="Province or city" places={VN_PROVINCES} chosen={value} onChoose={onChange} />
    </Labelled>
  );
}

interface PlacePickerProps {
  title: string;
  places: readonly string[];
  chosen: string;
  onChoose: (place: string) => void;
}

function PlacePicker({ title, places, chosen, onChoose }: PlacePickerProps) {
  const { name, isOpen, setIsOpen } = useOverlayState();
  const [text, setText] = useState("");
  const shown = useMemo(() => places.filter((place) => hasWord(place, text)), [places, text]);
  const isListed = places.includes(chosen);
  const close = () => {
    setIsOpen(false);
    setText("");
  };
  return (
    <>
      <Pressable
        onPress={() => setIsOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={title}
        className="h-14 flex-row items-center rounded-3xl border border-gray-200 bg-white px-5"
      >
        <Text className={`flex-1 text-[15px] font-bold ${isListed ? "text-[#1A1A1A]" : "text-gray-400"}`}>
          {isListed ? chosen : title}
        </Text>
        <ChevronDown size={18} color="#9CA3AF" />
      </Pressable>
      <AppModal visible={isOpen} name={name} onClose={close} height="75%" className="bg-white">
        <View className="flex-row items-center gap-3 px-5 pb-3 pt-6">
          <View className="h-12 flex-1 flex-row items-center gap-3 rounded-2xl bg-gray-100 px-4">
            <Search size={18} color="#9CA3AF" />
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder={`Search ${title.toLowerCase()}`}
              placeholderTextColor="#9CA3AF"
              autoCorrect={false}
              className="h-full flex-1 text-[15px] font-semibold text-gray-900"
            />
          </View>
          <Pressable
            onPress={close}
            accessibilityLabel="Close"
            className="h-12 w-12 items-center justify-center rounded-2xl bg-gray-100 active:scale-95"
          >
            <X size={18} color="#1A1A1A" />
          </Pressable>
        </View>
        <FlatList
          data={shown}
          keyExtractor={(place) => place}
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="px-3 pb-6"
          renderItem={({ item }) => (
            <Pressable
              onPress={() => {
                onChoose(item);
                close();
              }}
              className="flex-row items-center justify-between rounded-2xl px-4 py-3.5 active:bg-gray-50"
            >
              <Text className="flex-1 text-[15px] font-semibold text-gray-900">{item}</Text>
              {item === chosen ? <Check size={18} color="#65A30D" strokeWidth={3} /> : null}
            </Pressable>
          )}
          ListEmptyComponent={
            <Text className="py-10 text-center text-sm font-semibold text-gray-400">Nothing found</Text>
          }
        />
      </AppModal>
    </>
  );
}
