import React from "react";
import { sileo } from "@repo/app-ui";
import type { useOverlayState } from "@repo/ui";
import type { RestaurantDto } from "@/services/restaurant-api/contracts";
import type { StorePatch } from "@/services/restaurant-api/store";
import { tellFailure } from "@/shared/tell";
import { draftFromStore, storeDraftDirty, storeDraftPatch } from "./draft";
import { PlaceWindow, type Place } from "./PlaceWindow";

interface PlaceEditorProps {
  overlay: ReturnType<typeof useOverlayState>;
  store: RestaurantDto;
  isSaving: boolean;
  onSave: (patch: StorePatch) => Promise<unknown>;
}

/** Moves the store to another place. */
export function PlaceEditor({ overlay, store, isSaving, onSave }: PlaceEditorProps) {
  const close = () => overlay.setIsOpen(false);
  const save = async ({ address, latitude, longitude }: Place) => {
    const draft = {
      ...draftFromStore(store),
      address,
      latitude: String(latitude),
      longitude: String(longitude),
    };
    if (!storeDraftDirty(store, draft)) {
      close();
      return;
    }
    try {
      await onSave(storeDraftPatch(store, draft));
      close();
      sileo.success({ title: "Location saved", description: address });
    } catch (error) {
      tellFailure("Could not save the location", error);
    }
  };
  return (
    <PlaceWindow
      overlay={overlay}
      start={store}
      confirmText="Save location"
      isSaving={isSaving}
      onPick={(place) => void save(place)}
    />
  );
}
