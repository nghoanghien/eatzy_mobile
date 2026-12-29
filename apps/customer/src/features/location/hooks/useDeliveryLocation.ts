import { useEffect } from 'react';
import { useUIStore } from '@/store/uiStore';
import { useDeliveryLocationStore } from '@/store/deliveryLocationStore';
import { useUserLocation, DEFAULT_LOCATION_HCMC } from '@repo/hooks';
import type { UserLocation } from '@repo/hooks';
import { sileo } from '@repo/app-ui';

import { MAPBOX_TOKEN } from '@/shared/config/mapbox';

/** Stands there until the name of the place is known. */
export const PLACEHOLDER_ADDRESS = "Current location";

/**
 * Toạ độ đã thử geocode. Để ở cấp module vì nhiều màn hình cùng dùng hook này: mỗi vị trí chỉ gọi
 * Mapbox một lần. Nếu không, khi geocode thất bại (token sai, mất mạng) địa chỉ vẫn là placeholder
 * và effect sẽ gọi lại vô hạn.
 */
let lastGeocodedKey: string | null = null;

const isDefaultPlace = ({ latitude, longitude }: UserLocation) =>
  latitude === DEFAULT_LOCATION_HCMC.latitude && longitude === DEFAULT_LOCATION_HCMC.longitude;

// ======== Types ========

export interface DeliveryLocationResult {
  /** The currently selected delivery location coordinates */
  location: UserLocation;
  /** The full address string */
  address: string;
  /** Short place name if available */
  placeName?: string;
  /** Whether location is being determined */
  isLoading: boolean;
  /** Whether user has manually selected a location */
  isManuallySelected: boolean;
  /** Open the location picker modal */
  openLocationPicker: () => void;
}

// ======== Hook ========

/**
 * Hook to get the current delivery location
 * Prioritizes manually selected location, falls back to user's GPS location
 * 
 * Use this hook instead of useUserLocation when you need the delivery destination
 * (e.g., for searching nearby restaurants, calculating delivery distance)
 * 
 * @example
 * ```tsx
 * const { location, address, isLoading } = useDeliveryLocation();
 * 
 * // Use for API calls
 * const { restaurants } = useSearchRestaurants({
 *   latitude: location.latitude,
 *   longitude: location.longitude,
 * });
 * ```
 */
export function useDeliveryLocation(): DeliveryLocationResult {
  // Get selected location from store
  const { selectedLocation, isManuallySelected, setAutoLocation, updateAddress } = useDeliveryLocationStore();

  // Get user's GPS location as fallback
  const { location: userLocation, isLoading: isAsked, status, isFallback } = useUserLocation();
  // The phone is still asking the user whether the app may know: until the answer, that location is only the default one
  const isUserLocationLoading = isAsked || status === "requesting";

  // Auto-set initial location and fetch real address if not set
  useEffect(() => {
    const fetchAddress = async (lat: number, lng: number) => {
      try {
        const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?types=poi,address,place&limit=1&language=vi&access_token=${MAPBOX_TOKEN}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Mapbox geocoding ${res.status}`);
        const json = await res.json();

        const feature = json.features?.[0];
        // Another place may have been chosen in the meantime
        const now = useDeliveryLocationStore.getState().selectedLocation;
        if (now?.latitude !== lat || now.longitude !== lng) return;
        if (feature?.place_name) updateAddress(feature.place_name, feature.text || undefined);
      } catch (error) {
        console.warn("Geocoding failed:", error);
      }
    };

    if (isUserLocationLoading) return;

    // Use GPS location or fall back to HCMC
    const coords = userLocation || DEFAULT_LOCATION_HCMC;

    // Chosen by the app before the phone knew where it was: restaurants and distances were those of the city centre
    const isOutdated = !isManuallySelected && !isFallback && !!selectedLocation && isDefaultPlace(selectedLocation);

    // Case 1: No location at all - Init with placeholder
    if (!selectedLocation || isOutdated) {
      setAutoLocation({
        latitude: coords.latitude,
        longitude: coords.longitude,
        address: PLACEHOLDER_ADDRESS,
      });
      return;
    }

    // Case 2: Handled by geocoding - If the current address is just the placeholder, fetch the real address
    // We do this regardless of isManuallySelected because "Current location" is a dummy value.
    if (selectedLocation.address === PLACEHOLDER_ADDRESS) {
      // The name of the place that is chosen, which need not be where the phone is by now
      const { latitude, longitude } = selectedLocation;
      const key = `${latitude.toFixed(4)},${longitude.toFixed(4)}`;
      if (key === lastGeocodedKey) return;
      lastGeocodedKey = key;
      fetchAddress(latitude, longitude);
    }
  }, [userLocation, isUserLocationLoading, isFallback, selectedLocation, isManuallySelected, setAutoLocation, updateAddress]);

  // Determine effective location
  const effectiveLocation: UserLocation = selectedLocation
    ? { latitude: selectedLocation.latitude, longitude: selectedLocation.longitude }
    : userLocation || DEFAULT_LOCATION_HCMC;

  const isLoading = !selectedLocation && isUserLocationLoading;

  return {
    location: effectiveLocation,
    address: selectedLocation?.address || "Finding your location...",
    placeName: selectedLocation?.placeName,
    isLoading,
    isManuallySelected,
    openLocationPicker: () => {
      // This will be called from components that need to open the picker
      // The actual modal opening is handled by DeliveryLocationButton
      useUIStore.getState().setLocationPickerOpen(true);
    },
  };
}
