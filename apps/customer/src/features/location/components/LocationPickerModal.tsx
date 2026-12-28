import React, { memo } from "react";
import { View } from "react-native";
import { Overlay } from "@repo/ui";
import { FirstOpen, OnSheetAway } from "@repo/app-ui";
import { PlacePickerView, usePlaceSearch } from "@repo/app-ui/place";

export interface PickedLocation {
  latitude: number;
  longitude: number;
  address: string;
  placeName?: string;
}

interface PickerProps {
  onClose: () => void;
  onSelectLocation: (location: PickedLocation) => void;
  /** Where the map starts, and what is written under it. */
  latitude?: number;
  longitude?: number;
  address?: string;
  onOpenSaved?: () => void;
}

interface LocationPickerModalProps extends PickerProps {
  isOpen: boolean;
  /** For `tellOverlay`, so that the sheet moves at the tap. */
  name?: string;
  /** Build the empty page before it is opened. */
  keepMounted?: boolean;
}

export default function LocationPickerModal({ isOpen, name, keepMounted, ...picker }: LocationPickerModalProps) {
  return (
    <Overlay
      visible={isOpen}
      name={name}
      keepMounted={keepMounted}
      animationType="slide"
      onRequestClose={picker.onClose}
    >
      <View className="flex-1 bg-white">
        {/* Checkout has one of its own, which goes with each visit */}
        <FirstOpen id="location-picker" surface="#FFFFFF">
          <Picker {...picker} />
        </FirstOpen>
      </View>
    </Overlay>
  );
}

/** Does not know whether it is open, so that opening and closing leave it alone. */
const Picker = memo(function Picker({
  onClose,
  onSelectLocation,
  latitude,
  longitude,
  address,
  onOpenSaved,
}: PickerProps) {
  const initialPosition =
    latitude !== undefined && longitude !== undefined ? { lng: longitude, lat: latitude } : undefined;
  const search = usePlaceSearch({ initialPosition, initialAddress: address });

  const handleConfirm = () => {
    if (!search.mapPosition) return;
    onSelectLocation({
      latitude: search.mapPosition.lat,
      longitude: search.mapPosition.lng,
      address: search.currentAddress,
      placeName: search.selectedPlace?.text,
    });
    onClose();
  };

  return (
    <>
      {/* Every visit starts from the address in use */}
      <OnSheetAway
        onAway={() => search.reset(initialPosition, address)}
        version={`${latitude},${longitude},${address}`}
      />
      <PlacePickerView
        search={search}
        startsAtUser
        language="en"
        title="WHERE DO YOU WANT TO DELIVER?"
        subtitle="Drag and drop the pin or search for your address"
        confirmText="Confirm location"
        onClose={onClose}
        onConfirm={handleConfirm}
        confirmDisabled={!search.mapPosition || !search.currentAddress}
        onOpenSaved={
          onOpenSaved
            ? () => {
                onOpenSaved();
                onClose();
              }
            : undefined
        }
      />
    </>
  );
});
