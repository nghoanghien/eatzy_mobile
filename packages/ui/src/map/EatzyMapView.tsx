import React, { useEffect, useMemo, useRef, useState } from "react";
import { View, StyleSheet, TouchableOpacity, Text, type StyleProp, type ViewStyle } from "react-native";
import Mapbox, { isMapboxNativeAvailable } from "./mapboxModule";
import { useMapboxReady } from "./useMapboxReady";
import { getEnv, MAPBOX_CONFIG, VIETNAM_COORDINATES } from "@repo/config";
import { MapFallback, type MapFallbackProps } from "./MapFallback";
import { calculateCameraBounds, type CameraPadding, type LngLat } from "./utils/mapUtils";
import { LocateFixed } from "../icons";

export { isMapboxNativeAvailable };

export interface EatzyMapViewProps {
  /**
   * Shown instead of the default `MapFallback` when the native map cannot be used
   */
  fallback?: React.ReactNode;
  /**
   * Children components (Markers, RouteLines, Callouts)
   */
  children?: React.ReactNode;
  /**
   * Optional custom style URL (defaults to auto light/dark Eatzy map style)
   */
  styleURL?: string;
  /**
   * Initial center coordinate [longitude, latitude]. Defaults to Ho Chi Minh City.
   */
  initialCenter?: LngLat;
  /**
   * Initial camera zoom level. Defaults to 14.
   */
  initialZoom?: number;
  /**
   * List of [longitude, latitude] coordinates to automatically fit camera bounds
   */
  fitCoordinates?: LngLat[];
  /**
   * Safe padding around camera bounds to prevent occlusion by bottom sheets/headers
   */
  cameraPadding?: CameraPadding;
  /**
   * Override access token (defaults to EXPO_PUBLIC_MAPBOX_PUBLIC_TOKEN)
   */
  accessToken?: string;
  /**
   * Force simulation fallback mode (useful for testing or manual mock toggle)
   */
  forceFallback?: boolean;
  /**
   * Props forwarded to MapFallback when fallback mode is active
   */
  fallbackProps?: Partial<MapFallbackProps>;
  /**
   * Outer style container
   */
  style?: StyleProp<ViewStyle>;
  /**
   * Tailwind class names
   */
  className?: string;
  /**
   * Show recenter floating button when user manually pans the map
   */
  showRecenterButton?: boolean;
  /** Moves the camera back to `fitCoordinates` each time that it changes. */
  recenterKey?: number;
}

export const EatzyMapView: React.FC<EatzyMapViewProps> = ({
  fallback,
  children,
  styleURL,
  initialCenter = [
    VIETNAM_COORDINATES.HO_CHI_MINH.longitude,
    VIETNAM_COORDINATES.HO_CHI_MINH.latitude,
  ],
  initialZoom = MAPBOX_CONFIG.DEFAULT_ZOOM,
  fitCoordinates,
  cameraPadding = { top: 70, bottom: 130, left: 40, right: 40 },
  accessToken,
  forceFallback = false,
  fallbackProps,
  style,
  className,
  showRecenterButton = true,
  recenterKey,
}) => {
  const env = getEnv();
  const isMock = Boolean(env.EXPO_PUBLIC_ENABLE_MOCK);
  const isNativeAvailable = isMapboxNativeAvailable();

  const mapStatus = useMapboxReady(accessToken);
  const shouldUseFallback = forceFallback || mapStatus === "unavailable";

  // Try to determine theme without crashing if outside ThemeProvider
  // Defaults to dark style for immersive driver/delivery tracking
  const selectedStyleURL = useMemo(() => {
    if (styleURL) return styleURL;
    return MAPBOX_CONFIG.STYLES.DARK;
  }, [styleURL]);

  // Track whether user has manually panned or zoomed away from fitted bounds
  const [isUserPanning, setIsUserPanning] = useState(false);
  const cameraRef = useRef<any>(null);

  // Compute bounding box when fitCoordinates are provided and user hasn't panned
  const cameraBounds = useMemo(() => {
    if (!fitCoordinates || fitCoordinates.length === 0 || isUserPanning) {
      return null;
    }
    return calculateCameraBounds(fitCoordinates, cameraPadding);
  }, [fitCoordinates, cameraPadding, isUserPanning]);

  const handleRecenter = () => {
    setIsUserPanning(false);
    if (cameraRef.current && fitCoordinates && fitCoordinates.length > 0) {
      const bounds = calculateCameraBounds(fitCoordinates, cameraPadding);
      if (bounds) {
        cameraRef.current.fitBounds(
          bounds.ne,
          bounds.sw,
          [bounds.paddingTop, bounds.paddingRight, bounds.paddingBottom, bounds.paddingLeft],
          800
        );
      }
    }
  };
  useEffect(() => {
    if (recenterKey) handleRecenter();
    // Only when it is asked for
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recenterKey]);

  // Handle fallback rendering
  if (shouldUseFallback && fallback) {
    return (
      <View style={[styles.container, style]} className={className}>
        {fallback}
      </View>
    );
  }

  if (shouldUseFallback) {
    const fallbackReason = !isNativeAvailable
      ? "expo_go"
      : isMock
      ? "mock_mode"
      : "missing_token";

    return (
      <View style={[styles.container, style]} className={className}>
        <MapFallback
          reason={fallbackReason}
          currentSpeed={35}
          batteryLevel={90}
          {...fallbackProps}
        >
          {/* Note: React Native MarkerViews require native Mapbox wrapper, so in fallback mode
              MapFallback provides its own digital HUD without mounting native Mapbox children */}
        </MapFallback>
      </View>
    );
  }

  /** Over what floats on the map; `cameraPadding` also leaves room for a pin. */
  const ornamentBottom = Math.max(12, (cameraPadding.bottom ?? 0) - 76);

  // The token is still being handed to the native module
  if (mapStatus === "loading") return <View style={[styles.container, style]} className={className} />;

  return (
    <View style={[styles.container, style]} className={className}>
      <Mapbox.MapView
        style={styles.map}
        styleURL={selectedStyleURL}
        // A surface of its own lies under the window: black behind blurred glass, and not cut by round corners
        surfaceView={false}
        compassEnabled={false}
        scaleBarEnabled={false}
        logoEnabled={true}
        logoPosition={{ bottom: ornamentBottom, left: 12 }}
        attributionEnabled={true}
        attributionPosition={{ bottom: ornamentBottom, right: 12 }}
        onTouchStart={() => {
          setIsUserPanning(true);
        }}
      >
        <Mapbox.Camera
          ref={cameraRef}
          defaultSettings={{
            centerCoordinate: initialCenter,
            zoomLevel: initialZoom,
          }}
          bounds={
            cameraBounds
              ? {
                  ne: cameraBounds.ne,
                  sw: cameraBounds.sw,
                  paddingTop: cameraBounds.paddingTop,
                  paddingBottom: cameraBounds.paddingBottom,
                  paddingLeft: cameraBounds.paddingLeft,
                  paddingRight: cameraBounds.paddingRight,
                }
              : undefined
          }
          animationMode="flyTo"
          animationDuration={1000}
        />

        {children}
      </Mapbox.MapView>

      {/* Floating Recenter Button when user has panned away */}
      {showRecenterButton && isUserPanning && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleRecenter}
          className="absolute top-12 right-4 bg-dark-card/95 border border-lime-500/60 p-2.5 rounded-full shadow-2xl flex-row items-center gap-1.5"
        >
          <LocateFixed size={18} color="#A3E635" />
          <Text className="text-lime-400 text-xs font-bold pr-1">Fit route</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: "hidden",
    position: "relative",
  },
  map: {
    flex: 1,
  },
});

export default EatzyMapView;
