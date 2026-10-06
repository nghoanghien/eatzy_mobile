import React, { useState } from "react";
import { View, Text, TextInput, TextInputProps, TouchableOpacity, Modal, FlatList } from "react-native";
import { cn } from "../tailwind";
import { vietnamAdministrative, Province, District, Ward } from "../data/vietnamAdministrative";

export interface FloatingLabelInputProps extends TextInputProps {
  label: string;
  error?: string;
  className?: string;
}

export const FloatingLabelInput = React.forwardRef<TextInput, FloatingLabelInputProps>(
  ({ label, error, className, ...props }, ref) => {
    return (
      <View className="mb-4">
        <View className="bg-dark-card border border-dark-border rounded-2xl px-4 py-2">
          <Text className="text-gray-400 text-xs font-medium">{label}</Text>
          <TextInput
            ref={ref}
            placeholderTextColor="#6B7280"
            className={cn("text-white text-base py-1", className)}
            {...props}
          />
        </View>
        {error && <Text className="text-red-400 text-xs mt-1 pl-1">{error}</Text>}
      </View>
    );
  }
);

FloatingLabelInput.displayName = "FloatingLabelInput";

export const NumberInput: React.FC<{
  value: number;
  onChange: (val: number) => void;
  min?: number;
  max?: number;
  step?: number;
}> = ({ value, onChange, min = 0, max = 999, step = 1 }) => {
  return (
    <View className="flex-row items-center bg-dark-card border border-dark-border rounded-full p-1">
      <TouchableOpacity
        onPress={() => onChange(Math.max(min, value - step))}
        className="w-8 h-8 rounded-full bg-dark-border items-center justify-center"
      >
        <Text className="text-white font-bold text-base">-</Text>
      </TouchableOpacity>
      <Text className="text-white font-semibold text-sm px-3 min-w-[32px] text-center">{value}</Text>
      <TouchableOpacity
        onPress={() => onChange(Math.min(max, value + step))}
        className="w-8 h-8 rounded-full bg-lime-500 items-center justify-center"
      >
        <Text className="text-black font-bold text-base">+</Text>
      </TouchableOpacity>
    </View>
  );
};

export const CustomSelect: React.FC<{
  label: string;
  options: { label: string; value: string }[];
  selectedValue?: string;
  onSelect: (value: string) => void;
  placeholder?: string;
}> = ({ label, options, selectedValue, onSelect, placeholder = "Chọn..." }) => {
  const [open, setOpen] = useState(false);
  const selectedLabel = options.find((o) => o.value === selectedValue)?.label || placeholder;

  return (
    <View className="mb-4">
      <Text className="text-gray-300 text-sm font-medium mb-1.5 pl-1">{label}</Text>
      <TouchableOpacity
        onPress={() => setOpen(true)}
        className="bg-dark-card border border-dark-border px-4 py-3.5 rounded-2xl flex-row items-center justify-between"
      >
        <Text className={selectedValue ? "text-white text-base" : "text-gray-500 text-base"}>{selectedLabel}</Text>
        <Text className="text-gray-400 text-xs">▼</Text>
      </TouchableOpacity>

      <Modal transparent visible={open} animationType="slide">
        <View className="flex-1 bg-black/60 justify-end">
          <View className="bg-dark-surface rounded-t-3xl border-t border-dark-border max-h-[60%] p-4">
            <View className="flex-row justify-between items-center mb-3 pb-2 border-b border-dark-border">
              <Text className="text-white font-semibold text-base">{label}</Text>
              <TouchableOpacity onPress={() => setOpen(false)}>
                <Text className="text-lime-400 font-medium">Đóng</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={options}
              keyExtractor={(item) => item.value}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    onSelect(item.value);
                    setOpen(false);
                  }}
                  className="py-3 px-2 border-b border-dark-border/40 flex-row justify-between items-center"
                >
                  <Text className={item.value === selectedValue ? "text-lime-400 font-semibold" : "text-white"}>
                    {item.label}
                  </Text>
                  {item.value === selectedValue && <Text className="text-lime-400 font-bold">✓</Text>}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
};

export const AddressFields: React.FC<{
  onAddressChange?: (addr: { province?: string; district?: string; ward?: string; street?: string }) => void;
}> = ({ onAddressChange }) => {
  const [province, setProvince] = useState<string>("");
  const [district, setDistrict] = useState<string>("");
  const [ward, setWard] = useState<string>("");
  const [street, setStreet] = useState<string>("");

  const provinceOptions = vietnamAdministrative.provinces.map((p) => ({ label: p.name, value: p.code }));
  const districtList = province ? vietnamAdministrative.districts[province] || [] : [];
  const districtOptions = districtList.map((d) => ({ label: d.name, value: d.code }));
  const wardList = district ? vietnamAdministrative.wards[district] || [] : [];
  const wardOptions = wardList.map((w) => ({ label: w.name, value: w.code }));

  return (
    <View className="gap-1">
      <CustomSelect
        label="Tỉnh / Thành phố"
        options={provinceOptions}
        selectedValue={province}
        onSelect={(val) => {
          setProvince(val);
          setDistrict("");
          setWard("");
        }}
      />
      {province ? (
        <CustomSelect
          label="Quận / Huyện"
          options={districtOptions}
          selectedValue={district}
          onSelect={(val) => {
            setDistrict(val);
            setWard("");
          }}
        />
      ) : null}
      {district ? (
        <CustomSelect
          label="Phường / Xã"
          options={wardOptions}
          selectedValue={ward}
          onSelect={(val) => setWard(val)}
        />
      ) : null}
      <FloatingLabelInput
        label="Số nhà, tên đường"
        value={street}
        onChangeText={(text) => {
          setStreet(text);
          onAddressChange?.({ province, district, ward, street: text });
        }}
      />
    </View>
  );
};
