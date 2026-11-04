import React, { useState } from "react";
import { Text, View } from "react-native";
import { Button, FloatingLabelInput, vietnamAdministrative } from "@repo/ui";
import { StoreSelect } from "./StoreSelect";
export function AddressComposer({
  onApply,
  onCancel,
}: {
  onApply: (address: string) => void;
  onCancel: () => void;
}) {
  const [province, setProvince] = useState(""),
    [district, setDistrict] = useState(""),
    [ward, setWard] = useState(""),
    [street, setStreet] = useState("");
  const provinces = vietnamAdministrative.provinces;
  const districts = vietnamAdministrative.districts[province] ?? [];
  const wards = vietnamAdministrative.wards[district] ?? [];
  const labels = [
    wards.find((value) => value.code === ward)?.name,
    districts.find((value) => value.code === district)?.name,
    provinces.find((value) => value.code === province)?.name,
  ];
  const ready = Boolean(street.trim() && labels.every(Boolean));
  return (
    <View
      style={{
        backgroundColor: "#1A1D24",
        padding: 16,
        borderRadius: 16,
        gap: 10,
      }}
    >
      <Text style={{ color: "white", fontSize: 20, fontWeight: "700" }}>
        Soạn địa chỉ mới
      </Text>
      <Text style={{ color: "#d1d5db" }}>
        Chỉ thay địa chỉ trong bản nháp khi nhấn Áp dụng. Bạn cũng có thể nhập
        địa chỉ đầy đủ trực tiếp ở trên.
      </Text>
      <StoreSelect
        label="Tỉnh / Thành phố"
        selectedValue={province}
        options={provinces.map((value) => ({
          label: value.name,
          value: value.code,
        }))}
        onSelect={(value) => {
          setProvince(value);
          setDistrict("");
          setWard("");
        }}
      />
      {province && (
        <StoreSelect
          label="Quận / Huyện"
          selectedValue={district}
          options={districts.map((value) => ({
            label: value.name,
            value: value.code,
          }))}
          onSelect={(value) => {
            setDistrict(value);
            setWard("");
          }}
        />
      )}
      {district && (
        <StoreSelect
          label="Phường / Xã"
          selectedValue={ward}
          options={wards.map((value) => ({
            label: value.name,
            value: value.code,
          }))}
          onSelect={setWard}
        />
      )}
      <FloatingLabelInput
        label="Số nhà, tên đường"
        accessibilityLabel="Số nhà, tên đường"
        value={street}
        onChangeText={setStreet}
      />
      <Button
        disabled={!ready}
        onPress={() => onApply([street.trim(), ...labels].join(", "))}
      >
        Áp dụng địa chỉ mới
      </Button>
      <Button variant="secondary" onPress={onCancel}>
        Đóng soạn địa chỉ
      </Button>
    </View>
  );
}
