import React from "react";
import { sileo } from "@repo/app-ui";
import { PlacePickerView, usePlaceSearch } from "@repo/app-ui/place";
import { Overlay, type useOverlayState } from "@repo/ui";
import type { RestaurantDto } from "@/services/restaurant-api/contracts";
import type { StorePatch } from "@/services/restaurant-api/store";
import { tellFailure } from "@/shared/tell";
import { draftFromStore, storeDraftDirty, storeDraftPatch } from "./draft";

interface PlaceEditorProps {
  overlay: ReturnType<typeof useOverlayState>;
  store: RestaurantDto;
  isSaving: boolean;
  onSave: (patch: StorePatch) => Promise<unknown>;
}

export const PlaceEditor = ({ overlay, ...rest }: PlaceEditorProps) => (
  <Overlay
    visible={overlay.isOpen}
    name={overlay.name}
    animationType="slide"
    onRequestClose={() => overlay.setIsOpen(false)}
  >
    <Picker {...rest} onClose={() => overlay.setIsOpen(false)} />
  </Overlay>
);

function Picker({ store, isSaving, onSave, onClose }: Omit<PlaceEditorProps, "overlay"> & { onClose: () => void }) {
  const search = usePlaceSearch({
    initialPosition: store.latitude && store.longitude ? { lat: store.latitude, lng: store.longitude } : undefined,
    initialAddress: store.address,
  });

  const save = async () => {
    if (!search.mapPosition) return;
    const draft = {
      ...draftFromStore(store),
      address: search.currentAddress,
      latitude: String(search.mapPosition.lat),
      longitude: String(search.mapPosition.lng),
    };
    if (!storeDraftDirty(store, draft)) {
      onClose();
      return;
    }
    try {
      await onSave(storeDraftPatch(store, draft));
      onClose();
      sileo.success({ title: "Location saved", description: search.currentAddress });
    } catch (error) {
      tellFailure("Could not save the location", error);
    }
  };

  return (
    <PlacePickerView
      language="en"
      search={search}
      title="Where is your store?"
      subtitle="Move the map under the pin or search for the address"
      confirmText="Save location"
      onClose={onClose}
      onConfirm={() => void save()}
      confirmDisabled={!search.mapPosition || !search.currentAddress || isSaving}
      isProcessing={isSaving}
    />
  );
}
