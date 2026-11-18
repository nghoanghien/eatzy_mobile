import React, { useState } from "react";
import { View } from "react-native";
import { vietnamAdministrative } from "../data/vietnamAdministrative";
import { CustomSelect } from "./CustomSelect";
import { FloatingLabelInput } from "./FloatingLabelField";

export interface AddressData {
  province?: string;
  district?: string;
  ward?: string;
  street?: string;
}

export interface AddressFieldsProps {
  onAddressChange?: (addr: AddressData) => void;
}

export const AddressFields: React.FC<AddressFieldsProps> = ({
  onAddressChange,
}) => {
  const [province, setProvince] = useState<string>("");
  const [district, setDistrict] = useState<string>("");
  const [ward, setWard] = useState<string>("");
  const [street, setStreet] = useState<string>("");

  const provinceOptions = vietnamAdministrative.provinces.map((p) => ({
    label: p.name,
    value: p.code,
  }));
  const districtList = province
    ? vietnamAdministrative.districts[province] || []
    : [];
  const districtOptions = districtList.map((d) => ({
    label: d.name,
    value: d.code,
  }));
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
