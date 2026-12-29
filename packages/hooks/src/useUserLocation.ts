import { useState, useEffect, useCallback, useRef } from "react";
import type * as ExpoLocation from "expo-location";
import { Linking } from "react-native";

/** Loaded on first use: the package throws when it is loaded in an app that does not have it, such as the admin app. */
const loadLocation = () => require("expo-location") as typeof ExpoLocation;

// Global __DEV__ declaration for React Native environment
declare const __DEV__: boolean;

// ======== Types ========

export type LocationStatus =
  | "idle"
  | "requesting"
  | "granted"
  | "denied"
  | "blocked"
  | "services_disabled"
  | "error";

export interface UserLocation {
  latitude: number;
  longitude: number;
  address?: string;
  city?: string;
}

export interface UseUserLocationOptions {
  /** Use default location as fallback when location retrieval fails or is denied (default: true) */
  useFallback?: boolean;
  /** Custom default location fallback (default: DEFAULT_LOCATION_HCMC) */
  defaultLocation?: UserLocation;
  /** Timeout in milliseconds for fetching GPS coordinates (default: 8000) */
  timeout?: number;
  /** Whether to automatically fetch location on mount (default: true) */
  autoFetch?: boolean;
}

export interface UseUserLocationResult {
  // Existing fields (strictly preserved)
  location: UserLocation;
  isLoading: boolean;
  error: string | null;
  updateLocation: (newLoc: Partial<UserLocation>) => void;

  // New fields
  status: LocationStatus;
  isFallback: boolean;
  refresh: () => Promise<void>;
  refetch: () => Promise<void>;
  openSettings: () => Promise<void>;
}

export interface LocationResolution {
  location: UserLocation;
  status: LocationStatus;
  isFallback: boolean;
  error: string | null;
  timestamp: number;
}

export interface FetchLocationOptions {
  force?: boolean;
  timeout?: number;
  defaultLocation?: UserLocation;
}

// ======== Constants ========

/** Default fallback location: Ho Chi Minh City center */
export const DEFAULT_LOCATION_HCMC: UserLocation = {
  latitude: 10.762622,
  longitude: 106.660172,
  address: "Quận 1, TP. Hồ Chí Minh",
  city: "Hồ Chí Minh",
};

/** Default fallback location: Hanoi center */
export const DEFAULT_LOCATION_HANOI: UserLocation = {
  latitude: 21.028511,
  longitude: 105.854444,
  address: "Quận Hoàn Kiếm, Hà Nội",
  city: "Hà Nội",
};

/** Default location alias for backward compatibility */
export const DEFAULT_LOCATION: UserLocation = DEFAULT_LOCATION_HCMC;

// ======== Module State for Deduplication & Caching ========

let inFlightFetchPromise: Promise<LocationResolution> | null = null;
let lastResolvedLocation: LocationResolution | null = null;
const subscribers = new Set<(resolution: LocationResolution) => void>();

/** Cache TTL: 30 seconds before initiating a fresh GPS fix */
const CACHE_TTL_MS = 30000;

export function subscribeToLocationUpdates(
  callback: (resolution: LocationResolution) => void
): () => void {
  subscribers.add(callback);
  return () => {
    subscribers.delete(callback);
  };
}

function notifySubscribers(resolution: LocationResolution): void {
  lastResolvedLocation = resolution;
  for (const subscriber of subscribers) {
    try {
      subscriber(resolution);
    } catch {
      // Ignore subscriber error to protect pipeline
    }
  }
}

/** Reset internal module state (useful for tests) */
export function _resetLocationModuleState(): void {
  inFlightFetchPromise = null;
  lastResolvedLocation = null;
  subscribers.clear();
}

/** Open system application settings (for blocked permissions) */
export async function openLocationSettings(): Promise<void> {
  try {
    await Linking.openSettings();
  } catch {
    // Fail silently without crashing
  }
}

// ======== Helpers ========

/** Check for developer mock coordinates in dev mode */
function getDevMockLocation(): UserLocation | null {
  if (typeof __DEV__ !== "undefined" && __DEV__) {
    const latStr = process.env.EXPO_PUBLIC_DEV_LOCATION_LAT;
    const lngStr = process.env.EXPO_PUBLIC_DEV_LOCATION_LNG;
    if (latStr && lngStr) {
      const lat = parseFloat(latStr);
      const lng = parseFloat(lngStr);
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
        return {
          latitude: lat,
          longitude: lng,
          address: process.env.EXPO_PUBLIC_DEV_LOCATION_ADDRESS || "Dev location",
          city: process.env.EXPO_PUBLIC_DEV_LOCATION_CITY || "Dev Environment",
        };
      }
    }
  }
  return null;
}

/** Format expo-location geocoded address into human-readable address and city */
function formatGeocodedAddress(geo: ExpoLocation.LocationGeocodedAddress): {
  address?: string;
  city?: string;
} {
  const parts: string[] = [];

  if (geo.streetNumber && geo.street) {
    parts.push(`${geo.streetNumber} ${geo.street}`);
  } else if (geo.street) {
    parts.push(geo.street);
  } else if (geo.name) {
    parts.push(geo.name);
  }

  if (geo.district) {
    parts.push(geo.district);
  } else if (geo.subregion) {
    parts.push(geo.subregion);
  }

  const cityName = geo.city || geo.region || undefined;
  if (cityName && !parts.includes(cityName)) {
    parts.push(cityName);
  }

  const address = parts.length > 0 ? parts.join(", ") : (geo.formattedAddress ?? undefined);
  return { address, city: cityName };
}

/** Wrap promise with a timeout */
async function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  errorMessage: string
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(errorMessage));
    }, ms);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
}

// ======== Core Deduplicated Location Fetcher ========

export async function requestLocationResolution(
  options: FetchLocationOptions = {}
): Promise<LocationResolution> {
  const {
    force = false,
    timeout = 8000,
    defaultLocation = DEFAULT_LOCATION_HCMC,
  } = options;

  // 1. Dev mock coordinate override (strictly active only in __DEV__)
  const devMock = getDevMockLocation();
  if (devMock) {
    const devResolution: LocationResolution = {
      location: devMock,
      status: "granted",
      isFallback: false,
      error: null,
      timestamp: Date.now(),
    };
    notifySubscribers(devResolution);
    return devResolution;
  }

  // 2. Return active in-flight promise if a fetch is already in progress
  if (inFlightFetchPromise) {
    return inFlightFetchPromise;
  }

  // 3. Return fresh cached location if not forced and within TTL
  if (!force && lastResolvedLocation && Date.now() - lastResolvedLocation.timestamp < CACHE_TTL_MS) {
    return lastResolvedLocation;
  }

  // 4. Create new deduplicated fetch promise
  inFlightFetchPromise = (async (): Promise<LocationResolution> => {
    try {
      const Location = loadLocation();
      // Step A: Check device location services status
      try {
        const providerStatus = await Location.getProviderStatusAsync();
        if (!providerStatus.locationServicesEnabled) {
          return {
            location: defaultLocation,
            status: "services_disabled",
            isFallback: true,
            error: "Location is turned off on this phone",
            timestamp: Date.now(),
          };
        }
      } catch {
        // Fall through to permission check if getProviderStatusAsync fails or unsupported
      }

      // Step B: Check foreground permissions
      let permission = await Location.getForegroundPermissionsAsync();

      if (permission.status !== Location.PermissionStatus.GRANTED) {
        if (!permission.canAskAgain) {
          return {
            location: defaultLocation,
            status: "blocked",
            isFallback: true,
            error: "Eatzy may not use your location. Please allow it in Settings.",
            timestamp: Date.now(),
          };
        }

        // Notify subscribers that system permission dialog is requesting
        notifySubscribers({
          location: lastResolvedLocation?.location ?? defaultLocation,
          status: "requesting",
          isFallback: lastResolvedLocation?.isFallback ?? true,
          error: null,
          timestamp: Date.now(),
        });

        // Request permission from system dialog
        permission = await Location.requestForegroundPermissionsAsync();

        if (permission.status !== Location.PermissionStatus.GRANTED) {
          const isBlocked = !permission.canAskAgain;
          return {
            location: defaultLocation,
            status: isBlocked ? "blocked" : "denied",
            isFallback: true,
            error: isBlocked
              ? "Eatzy may not use your location"
              : "You did not allow the use of your location",
            timestamp: Date.now(),
          };
        }
      }

      // Step C: Permission granted. Try last known position for instant response
      let currentCoords: { latitude: number; longitude: number } | null = null;
      try {
        const lastKnown = await Location.getLastKnownPositionAsync({
          maxAge: 60000,
        });
        if (lastKnown?.coords) {
          currentCoords = {
            latitude: lastKnown.coords.latitude,
            longitude: lastKnown.coords.longitude,
          };
          notifySubscribers({
            location: {
              latitude: currentCoords.latitude,
              longitude: currentCoords.longitude,
              address: lastResolvedLocation?.location.address,
              city: lastResolvedLocation?.location.city,
            },
            status: "granted",
            isFallback: false,
            error: null,
            timestamp: Date.now(),
          });
        }
      } catch {
        // Ignore error on last known position
      }

      // Step D: Fetch fresh GPS coordinates with Balanced accuracy and timeout
      try {
        const position = await withTimeout(
          Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          }),
          timeout,
          "Finding your location took too long"
        );
        currentCoords = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
      } catch (gpsError) {
        // If last known coordinates were successfully retrieved earlier, continue with them
        if (!currentCoords) {
          return {
            location: defaultLocation,
            status: "error",
            isFallback: true,
            error: gpsError instanceof Error ? gpsError.message : "Your location could not be found",
            timestamp: Date.now(),
          };
        }
      }

      // Step E: Reverse geocode to resolve human-readable address & city
      let address: string | undefined;
      let city: string | undefined;

      try {
        const geocoded = await Location.reverseGeocodeAsync({
          latitude: currentCoords.latitude,
          longitude: currentCoords.longitude,
        });
        if (geocoded && geocoded.length > 0 && geocoded[0]) {
          const formatted = formatGeocodedAddress(geocoded[0]);
          address = formatted.address;
          city = formatted.city;
        }
      } catch {
        // Reverse geocoding failure is non-fatal
      }

      return {
        location: {
          latitude: currentCoords.latitude,
          longitude: currentCoords.longitude,
          address: address || lastResolvedLocation?.location.address,
          city: city || lastResolvedLocation?.location.city,
        },
        status: "granted",
        isFallback: false,
        error: null,
        timestamp: Date.now(),
      };
    } finally {
      inFlightFetchPromise = null;
    }
  })();

  const result = await inFlightFetchPromise;
  notifySubscribers(result);
  return result;
}

// ======== Main Hook ========

export function useUserLocation(options: UseUserLocationOptions = {}): UseUserLocationResult {
  const {
    useFallback = true,
    defaultLocation = DEFAULT_LOCATION_HCMC,
    timeout = 8000,
    autoFetch = true,
  } = options;

  // Initialize state with cached location if present, else defaultLocation
  const [location, setLocation] = useState<UserLocation>(() => {
    if (lastResolvedLocation) {
      return lastResolvedLocation.isFallback && defaultLocation
        ? defaultLocation
        : lastResolvedLocation.location;
    }
    return defaultLocation;
  });

  const [isLoading, setIsLoading] = useState<boolean>(() => {
    return autoFetch && !lastResolvedLocation;
  });

  const [status, setStatus] = useState<LocationStatus>(() => {
    return lastResolvedLocation?.status ?? "idle";
  });

  const [isFallback, setIsFallback] = useState<boolean>(() => {
    return lastResolvedLocation?.isFallback ?? true;
  });

  const [error, setError] = useState<string | null>(() => {
    return lastResolvedLocation?.error ?? null;
  });

  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const handleResolutionUpdate = useCallback(
    (res: LocationResolution) => {
      if (!isMountedRef.current) return;
      if (res.isFallback) {
        setLocation(useFallback ? (options.defaultLocation || defaultLocation) : res.location);
      } else {
        setLocation(res.location);
      }
      setStatus(res.status);
      setIsFallback(res.isFallback);
      setError(res.error);
      setIsLoading(false);
    },
    [useFallback, defaultLocation, options.defaultLocation]
  );

  // Subscribe to deduplicated location updates across all components
  useEffect(() => {
    const unsubscribe = subscribeToLocationUpdates(handleResolutionUpdate);
    return () => {
      unsubscribe();
    };
  }, [handleResolutionUpdate]);

  const executeFetch = useCallback(
    async (force: boolean = false) => {
      if (isMountedRef.current) {
        setIsLoading(true);
        setError(null);
      }
      try {
        const res = await requestLocationResolution({
          force,
          timeout,
          defaultLocation,
        });
        if (isMountedRef.current) {
          handleResolutionUpdate(res);
        }
      } catch (err) {
        if (isMountedRef.current) {
          const errMsg = err instanceof Error ? err.message : "Your location could not be found";
          setError(errMsg);
          setStatus("error");
          setIsFallback(true);
          if (useFallback) {
            setLocation(defaultLocation);
          }
          setIsLoading(false);
        }
      }
    },
    [handleResolutionUpdate, timeout, defaultLocation, useFallback]
  );

  // Fetch on mount if autoFetch is true
  useEffect(() => {
    if (autoFetch) {
      void executeFetch(false);
    }
  }, [autoFetch, executeFetch]);

  // Backward-compatible updateLocation function
  const updateLocation = useCallback((newLoc: Partial<UserLocation>) => {
    setLocation((prev) => ({ ...prev, ...newLoc }));
    setIsFallback(false);
  }, []);

  const refresh = useCallback(async () => {
    await executeFetch(true);
  }, [executeFetch]);

  const openSettings = useCallback(async () => {
    await openLocationSettings();
  }, []);

  return {
    location,
    isLoading,
    error,
    status,
    isFallback,
    updateLocation,
    refresh,
    refetch: refresh,
    openSettings,
  };
}
