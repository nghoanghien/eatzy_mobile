import React, { useEffect } from "react";
import { Modal } from "react-native";
import PlacePickerView from "./PlacePickerView";
import { usePlaceSearch } from "../hooks/usePlaceSearch";

interface LocationPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectLocation: (location: {
    latitude: number;
    longitude: number;
    address: string;
    placeName?: string;
  }) => void;
  initialLocation?: { latitude: number; longitude: number };
  initialAddress?: string;
  onOpenSaved?: () => void;
}

export default function LocationPickerModal({
  isOpen,
  onClose,
  onSelectLocation,
  initialLocation,
  initialAddress,
  onOpenSaved,
}: LocationPickerModalProps) {
  const initialPosition = initialLocation
    ? { lng: initialLocation.longitude, lat: initialLocation.latitude }
    : undefined;
  const search = usePlaceSearch({ initialPosition, initialAddress });
  const { reset } = search;

  // Reset state each time the modal opens
  useEffect(() => {
    if (isOpen) reset(initialPosition, initialAddress);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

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
    <Modal visible={isOpen} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      {isOpen ? (
        <PlacePickerView
          search={search}
          title="WHERE DO YOU WANT TO DELIVER?"
          subtitle="Drag the map or search for your address"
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
      ) : null}
    </Modal>
  );
}
