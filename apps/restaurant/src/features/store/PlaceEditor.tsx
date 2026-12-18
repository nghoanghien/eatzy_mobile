import React from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { BlurredBackdrop, sileo, useIsTablet } from "@repo/app-ui";
import { PlacePickerView, usePlaceSearch } from "@repo/app-ui/place";
import { Overlay, OverlayPanel, type useOverlayState } from "@repo/ui";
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

/** The whole screen of a phone. On a tablet a window, with the page out of focus around it. */
export function PlaceEditor({ overlay, ...rest }: PlaceEditorProps) {
  const isTablet = useIsTablet();
  const screen = useWindowDimensions();
  const width = Math.min(1040, screen.width - 2 * AROUND);
  const close = () => overlay.setIsOpen(false);
  return (
    <Overlay
      visible={overlay.isOpen}
      name={overlay.name}
      animationType={isTablet ? "panel" : "slide"}
      onRequestClose={close}
    >
      {isTablet ? (
        <>
          <BlurredBackdrop onPress={close} />
          <OverlayPanel damping={18} pointerEvents="box-none" className="h-full items-center justify-center">
            <View
              className="overflow-hidden rounded-[40px] bg-white"
              style={[styles.window, { width, height: screen.height * 0.86 }]}
            >
              <Picker {...rest} windowWidth={width} onClose={close} />
            </View>
          </OverlayPanel>
        </>
      ) : (
        <Picker {...rest} onClose={close} />
      )}
    </Overlay>
  );
}

/** At each side of the window, at least. */
const AROUND = 48;

interface PickerProps extends Omit<PlaceEditorProps, "overlay"> {
  windowWidth?: number;
  onClose: () => void;
}

function Picker({ store, isSaving, onSave, windowWidth, onClose }: PickerProps) {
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
      windowWidth={windowWidth}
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

const styles = StyleSheet.create({ window: { boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)" } });
