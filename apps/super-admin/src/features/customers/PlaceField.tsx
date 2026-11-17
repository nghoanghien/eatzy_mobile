import React, { useMemo, useState } from "react";
import { FlatList, Text, TextInput, View } from "react-native";
import { AppModal } from "@repo/app-ui";
import { Check, ChevronDown, Pressable, Search, vietnamAdministrative, X, useOverlayState } from "@repo/ui";
import { Labelled } from "@/components/Fields";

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

interface Place {
  code: string;
  name: string;
}

/** Province, then district and ward where the list has them. What is chosen is kept as one line of text. */
export function PlaceField({ label, value, onChange }: PlaceFieldProps) {
  const { provinces, districts, wards } = vietnamAdministrative;
  const [province, setProvince] = useState<Place | null>(null);
  const [district, setDistrict] = useState<Place | null>(null);
  const [ward, setWard] = useState<Place | null>(null);
  const say = (...parts: (Place | null)[]) =>
    onChange(
      parts
        .filter((place): place is Place => !!place)
        .map(({ name }) => name)
        .join(", "),
    );
  const districtsHere = province ? (districts[province.code] ?? []) : [];
  const wardsHere = district ? (wards[district.code] ?? []) : [];

  return (
    <Labelled label={label} hint={value ? `Đang lưu: ${value}` : "Chưa có quê quán"}>
      <View className="gap-2">
        <PlacePicker
          title="Tỉnh, thành phố"
          places={provinces}
          chosen={province}
          onChoose={(next) => {
            setProvince(next);
            setDistrict(null);
            setWard(null);
            say(next);
          }}
        />
        {districtsHere.length > 0 ? (
          <PlacePicker
            title="Quận, huyện"
            places={districtsHere}
            chosen={district}
            onChoose={(next) => {
              setDistrict(next);
              setWard(null);
              say(next, province);
            }}
          />
        ) : null}
        {wardsHere.length > 0 ? (
          <PlacePicker
            title="Phường, xã"
            places={wardsHere}
            chosen={ward}
            onChoose={(next) => {
              setWard(next);
              say(next, district, province);
            }}
          />
        ) : null}
      </View>
    </Labelled>
  );
}

interface PlacePickerProps {
  title: string;
  places: Place[];
  chosen: Place | null;
  onChoose: (place: Place) => void;
}

function PlacePicker({ title, places, chosen, onChoose }: PlacePickerProps) {
  const { name, isOpen, setIsOpen } = useOverlayState();
  const [text, setText] = useState("");
  const shown = useMemo(() => places.filter((place) => hasWord(place.name, text)), [places, text]);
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
        className="h-14 flex-row items-center rounded-[20px] border border-gray-100 bg-gray-50 px-4"
      >
        <Text className={`flex-1 text-[15px] font-semibold ${chosen ? "text-gray-900" : "text-gray-400"}`}>
          {chosen?.name ?? title}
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
              placeholder={`Tìm ${title.toLowerCase()}`}
              placeholderTextColor="#9CA3AF"
              autoCorrect={false}
              className="h-full flex-1 text-[15px] font-semibold text-gray-900"
            />
          </View>
          <Pressable
            onPress={close}
            accessibilityLabel="Đóng"
            className="h-12 w-12 items-center justify-center rounded-2xl bg-gray-100 active:scale-95"
          >
            <X size={18} color="#1A1A1A" />
          </Pressable>
        </View>
        <FlatList
          data={shown}
          keyExtractor={({ code }) => code}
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
              <Text className="flex-1 text-[15px] font-semibold text-gray-900">{item.name}</Text>
              {item.code === chosen?.code ? <Check size={18} color="#65A30D" strokeWidth={3} /> : null}
            </Pressable>
          )}
          ListEmptyComponent={
            <Text className="py-10 text-center text-sm font-semibold text-gray-400">Không tìm thấy</Text>
          }
        />
      </AppModal>
    </>
  );
}
