import React, { forwardRef, memo, useCallback, useImperativeHandle, useRef } from "react";
import { StatusBar } from "expo-status-bar";
import type { IAddress } from "@repo/types";
import { useOverlayState } from "@repo/ui";
import { useIdleReady } from "@/hooks/useIdleReady";
import SavedAddressesModal from "@/features/profile/components/modals/SavedAddressesModal";
import LocationPickerModal, { type PickedLocation } from "./LocationPickerModal";

type SheetState = ReturnType<typeof useOverlayState>;

interface DeliveryPickerProps {
  location?: { latitude: number; longitude: number } | null;
  address?: string;
  onSelect: (location: PickedLocation) => void;
}

/** The map to pick a delivery address on, and the list of saved addresses one can go to from there. */
export function DeliveryPicker({
  picker,
  saved,
  prepareAfter,
  location,
  address,
  onSelect,
}: DeliveryPickerProps & {
  picker: SheetState;
  saved: SheetState;
  prepareAfter: number;
}) {
  const isPrepared = useIdleReady(prepareAfter);
  // The list is one tap away as soon as the map is there
  const isSavedPrepared = useIdleReady(700, picker.isOpen);

  // Same functions every time, or both sheets would render whenever the page does
  const latest = useRef({ picker, saved, onSelect });
  latest.current = { picker, saved, onSelect };
  const closePicker = useCallback(() => latest.current.picker.setIsOpen(false), []);
  const closeSaved = useCallback(() => latest.current.saved.setIsOpen(false), []);
  const openSaved = useCallback(() => latest.current.saved.setIsOpen(true), []);
  const select = useCallback((next: PickedLocation) => latest.current.onSelect(next), []);
  const selectSaved = useCallback(
    (addr: IAddress) => {
      latest.current.onSelect({
        latitude: addr.latitude ?? 0,
        longitude: addr.longitude ?? 0,
        address: addr.address_line || addr.addressLine || "",
        placeName: addr.label,
      });
      closeSaved();
      closePicker();
    },
    [closePicker, closeSaved],
  );

  return (
    <>
      {(picker.isOpen || saved.isOpen) && <StatusBar style="dark" animated />}
      <LocationPickerModal
        isOpen={picker.isOpen}
        name={picker.name}
        keepMounted={isPrepared}
        onClose={closePicker}
        onSelectLocation={select}
        latitude={location?.latitude}
        longitude={location?.longitude}
        address={address}
        onOpenSaved={openSaved}
      />
      <SavedAddressesModal
        isOpen={saved.isOpen}
        name={saved.name}
        keepMounted={isSavedPrepared}
        onClose={closeSaved}
        onSelect={selectSaved}
      />
    </>
  );
}

export interface DeliveryPickerHandle {
  open: () => void;
}

/** Keeps to itself whether it is open, for pages that take long to render. */
export const PageDeliveryPicker = memo(
  forwardRef<DeliveryPickerHandle, DeliveryPickerProps>(function PageDeliveryPicker(props, ref) {
    const picker = useOverlayState();
    const saved = useOverlayState();
    const { setIsOpen } = picker;
    useImperativeHandle(ref, () => ({ open: () => setIsOpen(true) }), [setIsOpen]);
    return <DeliveryPicker {...props} picker={picker} saved={saved} prepareAfter={2000} />;
  }),
);
