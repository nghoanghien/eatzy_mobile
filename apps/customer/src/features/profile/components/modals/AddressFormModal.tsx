import React, { useEffect, useState } from "react";
import { Overlay } from "@repo/ui";
import { TextInput, View } from "react-native";
import type { IAddress } from "@repo/types";
import { FocusRing } from "@repo/app-ui";
import { PlacePickerView, usePlaceSearch } from "@repo/app-ui/place";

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
  const [isLabelFocused, setIsLabelFocused] = useState(false);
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
          // A saved address stays where it is, or it would be changed without anyone noticing
          startsAtUser={!initialData}
          language="en"
          title={initialData ? "Update address" : "Add new address"}
          subtitle="Drag and drop the pin or search for your address"
          addressCaption="Selected address"
          confirmText={initialData ? "Save changes" : "Add new address"}
          onClose={onClose}
          onConfirm={handleConfirm}
          confirmDisabled={!canConfirm}
          isProcessing={isProcessing}
          headerExtra={
            <View className="mx-3 mt-3">
              <FocusRing isFocused={isLabelFocused} radius={16} />
              <TextInput
                onFocus={() => setIsLabelFocused(true)}
                onBlur={() => setIsLabelFocused(false)}
                value={label}
                onChangeText={setLabel}
                placeholder="Label: Home, Office..."
                placeholderTextColor="#9CA3AF"
                className="h-11 px-4 rounded-2xl bg-slate-50/60 border-2 border-dashed border-slate-200 text-[#1A1A1A] font-bold text-sm"
              />
            </View>
          }
        />
      ) : null}
    </Overlay>
  );
}
