import React, { useEffect, useState } from "react";
import { Overlay } from "@repo/ui";
import { Text, TextInput, View } from "react-native";
import type { IAddress } from "@repo/types";
import PlacePickerView from "@/features/location/components/PlacePickerView";
import { usePlaceSearch } from "@/features/location/hooks/usePlaceSearch";

interface AddressFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (address: IAddress) => void;
  initialData?: IAddress | null;
  isProcessing?: boolean;
}

/** Create / edit a saved address: label + map position + resolved address line. */
export default function AddressFormModal({
  isOpen,
  onClose,
  onConfirm,
  initialData,
  isProcessing = false,
}: AddressFormModalProps) {
  const [label, setLabel] = useState("");

  const initialPosition =
    initialData?.latitude && initialData?.longitude
      ? { lat: initialData.latitude, lng: initialData.longitude }
      : undefined;
  const initialAddress = initialData?.address_line || initialData?.addressLine || "";
  const search = usePlaceSearch({ initialPosition, initialAddress });
  const { reset } = search;

  useEffect(() => {
    if (!isOpen) return;
    setLabel(initialData?.label || "");
    reset(initialPosition, initialAddress);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialData]);

  const canConfirm = Boolean(search.mapPosition && search.currentAddress && label.trim());

  const handleConfirm = () => {
    if (!canConfirm || !search.mapPosition) return;
    onConfirm({
      ...(initialData?.id ? { id: initialData.id } : {}),
      label: label.trim(),
      addressLine: search.currentAddress,
      address_line: search.currentAddress,
      latitude: search.mapPosition.lat,
      longitude: search.mapPosition.lng,
    });
  };

  return (
    <Overlay visible={isOpen} animationType="slide" onRequestClose={onClose}>
      {isOpen ? (
        <PlacePickerView
          search={search}
          title={initialData ? "Edit address" : "New address"}
          subtitle="Name your address, then drag the map or search"
          confirmText={initialData ? "Save changes" : "Save address"}
          onClose={onClose}
          onConfirm={handleConfirm}
          confirmDisabled={!canConfirm}
          isProcessing={isProcessing}
          headerExtra={
            <View className="px-3 pt-3 gap-1">
              <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">LABEL</Text>
              <TextInput
                value={label}
                onChangeText={setLabel}
                placeholder="Label: Home, Office..."
                placeholderTextColor="#9CA3AF"
                className="h-11 px-4 rounded-xl bg-slate-50 border-2 border-dashed border-slate-200 text-[#1A1A1A] font-bold text-sm"
              />
            </View>
          }
        />
      ) : null}
    </Overlay>
  );
}
