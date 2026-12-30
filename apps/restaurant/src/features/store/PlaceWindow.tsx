import React from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { BlurredBackdrop, useIsTablet } from "@repo/app-ui";
import { PlacePickerView, usePlaceSearch } from "@repo/app-ui/place";
import { Overlay, OverlayPanel, type useOverlayState } from "@repo/ui";

export interface Place {
  address: string;
  latitude: number;
  longitude: number;
}

interface PlaceWindowProps {
  overlay: ReturnType<typeof useOverlayState>;
  /** Where the map begins. */
  start: Partial<Place>;
  confirmText: string;
  isSaving?: boolean;
  /** Without a place to begin with, the map goes to where the phone is. */
  startsAtUser?: boolean;
  onPick: (place: Place) => void;
}

/** The whole screen of a phone. On a tablet a window, with the page out of focus around it. */
export function PlaceWindow({ overlay, ...rest }: PlaceWindowProps) {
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

interface PickerProps extends Omit<PlaceWindowProps, "overlay"> {
  windowWidth?: number;
  onClose: () => void;
}

function Picker({ start, confirmText, isSaving, startsAtUser, onPick, windowWidth, onClose }: PickerProps) {
  const { address, latitude, longitude } = start;
  const search = usePlaceSearch({
    initialPosition: latitude && longitude ? { lat: latitude, lng: longitude } : undefined,
    initialAddress: address,
  });
  const { mapPosition, currentAddress } = search;
  return (
    <PlacePickerView
      windowWidth={windowWidth}
      search={search}
      startsAtUser={startsAtUser}
      title="Where is your store?"
      subtitle="Move the map or search for the address"
      confirmText={confirmText}
      onClose={onClose}
      onConfirm={() => {
        if (mapPosition) onPick({ address: currentAddress, latitude: mapPosition.lat, longitude: mapPosition.lng });
      }}
      confirmDisabled={!mapPosition || !currentAddress || isSaving}
      isProcessing={isSaving}
    />
  );
}

const styles = StyleSheet.create({ window: { boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)" } });
