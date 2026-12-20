import React, { useEffect, useRef } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Mapbox, MapPin, Hand, useMapboxReady } from "@repo/ui";
import { MAPBOX_CONFIG, VIETNAM_COORDINATES } from "@repo/config";
import type { MapPosition } from "./usePlaceSearch";

const WORDS = {
  vi: {
    failed: "Chưa mở được bản đồ. Hãy tìm kiếm địa chỉ hoặc dùng vị trí hiện tại.",
    still: "Chưa mở được bản đồ",
    hint: "Kéo bản đồ để chọn vị trí",
  },
  en: {
    failed: "The map did not open. Search for the address or use your current location.",
    still: "The map could not be opened",
    hint: "Move the map to choose the place",
  },
};
export type PlaceLanguage = keyof typeof WORDS;

interface PlaceMapProps {
  language?: PlaceLanguage;
  /** Only shows the place: no gestures, no hint. */
  isStill?: boolean;
  /** Current pin position. */
  pickupPos?: MapPosition;
  /** Fired once the user stops moving the map (idle) — the pin stays fixed at the map centre. */
  onPickupChange?: (pos: MapPosition) => void;
  /** A finger starts to move the map. */
  onGrab?: () => void;
  /** Increment to re-centre the camera on `pickupPos` (search result / GPS). */
  flyVersion?: number;
  /** How far the map ends above the bottom, so that its centre is in the free area. Less than the footer covers. */
  bottomInset?: number;
  /** Where the hint stands, below what covers the top. */
  hintTop?: number;
}

/**
 * Map for the delivery-location picker. On mobile we use the "fixed centre pin" pattern
 * (pan the map under the pin) instead of web's draggable marker — far more usable with a thumb.
 */
export function PlaceMap({
  language = "vi",
  isStill,
  pickupPos,
  onPickupChange,
  onGrab,
  flyVersion,
  bottomInset = 0,
  hintTop = 176,
}: PlaceMapProps) {
  const cameraRef = useRef<{ setCamera: (config: Record<string, unknown>) => void } | null>(null);
  const lastFlyVersion = useRef(flyVersion);
  const isGrabbed = useRef(false);
  const mapStatus = useMapboxReady();
  /** Where the camera starts. */
  const first = useRef<{ centerCoordinate: [number, number]; zoomLevel: number }>();

  const center: [number, number] = pickupPos
    ? [pickupPos.lng, pickupPos.lat]
    : [VIETNAM_COORDINATES.HO_CHI_MINH.longitude, VIETNAM_COORDINATES.HO_CHI_MINH.latitude];

  // Fly to the position whenever the parent asks for it (search result / locate me)
  useEffect(() => {
    if (flyVersion === lastFlyVersion.current) return;
    lastFlyVersion.current = flyVersion;
    cameraRef.current?.setCamera({
      centerCoordinate: center,
      zoomLevel: 16,
      animationDuration: 800,
      animationMode: "flyTo",
    });
  }, [flyVersion]); // eslint-disable-line react-hooks/exhaustive-deps

  // Always the same object, or the camera would be drawn again with every new position. The map answers that by repeating
  // its last flight, and a map that was just moved by hand would go back to where it came from
  if (mapStatus === "ready") first.current ??= { centerCoordinate: center, zoomLevel: 16 };

  if (mapStatus === "loading") return <View className="flex-1 bg-gray-100" />;

  if (mapStatus === "unavailable") {
    return (
      <View className="flex-1 items-center justify-center bg-gray-100 gap-3 px-8">
        <View className="w-16 h-16 rounded-3xl bg-white items-center justify-center shadow-sm">
          <MapPin size={28} color="#78C841" />
        </View>
        <Text className="text-sm font-bold text-gray-500 text-center">
          {WORDS[language][isStill ? "still" : "failed"]}
        </Text>
      </View>
    );
  }

  return (
    <View style={StyleSheet.absoluteFill}>
      <Mapbox.MapView
        // Not the `padding` of the camera: on its own it moves a map that is still opening to latitude 0
        style={[StyleSheet.absoluteFill, { bottom: bottomInset }]}
        styleURL={MAPBOX_CONFIG.STYLES.STREETS}
        // Part of the page, so that it moves with the sheet and is cut by its round corners
        surfaceView={false}
        scrollEnabled={!isStill}
        zoomEnabled={!isStill}
        rotateEnabled={!isStill}
        pitchEnabled={!isStill}
        compassEnabled={false}
        scaleBarEnabled={false}
        logoEnabled={false}
        attributionEnabled={false}
        // The map keeps its touches to itself, and only says so here
        onCameraChanged={({ gestures }: { gestures: { isGestureActive: boolean } }) => {
          if (!gestures.isGestureActive || isGrabbed.current) return;
          isGrabbed.current = true;
          onGrab?.();
        }}
        onMapIdle={(state: { properties: { center: [number, number] } }) => {
          isGrabbed.current = false;
          const [lng, lat] = state.properties.center;
          onPickupChange?.({ lng, lat });
        }}
      >
        <Mapbox.Camera ref={cameraRef} defaultSettings={first.current} />
      </Mapbox.MapView>

      {/* Fixed centre pin */}
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { paddingBottom: bottomInset }]}
        className="items-center justify-center"
      >
        <View className="items-center" style={{ marginBottom: 56 }}>
          <View className="w-11 h-11 rounded-full bg-primary items-center justify-center border-4 border-white shadow-lg">
            <MapPin size={20} color="#fff" strokeWidth={2.5} />
          </View>
          <View className="w-1 h-3 bg-primary" />
          <View className="w-2 h-1 rounded-full bg-black/20" />
        </View>
      </View>

      {isStill ? null : (
        <View
          pointerEvents="none"
          style={{ top: hintTop }}
          className="absolute self-center flex-row items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/80"
        >
          <Hand size={12} color="#6B7280" />
          <Text className="text-[10px] font-bold text-gray-500">{WORDS[language].hint}</Text>
        </View>
      )}
    </View>
  );
}
