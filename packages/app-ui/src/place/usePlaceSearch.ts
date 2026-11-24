import { useCallback, useEffect, useRef, useState } from "react";
import * as Location from "expo-location";
import { getEnv } from "@repo/config";

/** The public one, for the search on the web service of the map. */
const MAPBOX_TOKEN = getEnv().EXPO_PUBLIC_MAPBOX_PUBLIC_TOKEN;

export interface PlaceSuggestion {
  id: string;
  text: string;
  place_name: string;
  center: [number, number];
}

export interface MapPosition {
  lng: number;
  lat: number;
}

interface UsePlaceSearchOptions {
  initialPosition?: MapPosition;
  initialAddress?: string;
}

interface MapboxFeature {
  id: string;
  text: string;
  place_name: string;
  center: [number, number];
}

const GEOCODING_URL = "https://api.mapbox.com/geocoding/v5/mapbox.places";

/**
 * Shared state machine for "pick an address on the map" flows
 * (delivery location picker + saved address form): debounced Mapbox search,
 * reverse geocoding, GPS locate and the currently selected position/address.
 */
export function usePlaceSearch({ initialPosition, initialAddress }: UsePlaceSearchOptions = {}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedPlace, setSelectedPlace] = useState<PlaceSuggestion | null>(null);
  const [mapPosition, setMapPosition] = useState<MapPosition | undefined>(initialPosition);
  const [currentAddress, setCurrentAddress] = useState(initialAddress ?? "");
  const [isLocating, setIsLocating] = useState(false);
  const [flyVersion, setFlyVersion] = useState(0);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const justSelectedRef = useRef(false);

  useEffect(
    () => () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    },
    [],
  );

  const reset = useCallback((position?: MapPosition, address?: string) => {
    setSearchQuery("");
    setSuggestions([]);
    setSelectedPlace(null);
    setMapPosition(position);
    setCurrentAddress(address ?? "");
  }, []);

  const searchPlaces = useCallback(async (query: string) => {
    if (!query.trim() || query.length < 2) {
      setSuggestions([]);
      return;
    }
    setIsSearching(true);
    try {
      const url = `${GEOCODING_URL}/${encodeURIComponent(query)}.json?country=vn&types=poi,address,place&limit=6&language=vi&access_token=${MAPBOX_TOKEN}`;
      const json = await (await fetch(url)).json();
      setSuggestions(
        ((json.features ?? []) as MapboxFeature[]).map((f) => ({
          id: f.id,
          text: f.text,
          place_name: f.place_name,
          center: f.center,
        })),
      );
    } catch (error) {
      console.error("Search error:", error);
      setSuggestions([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  const handleSearchChange = useCallback(
    (value: string) => {
      setSearchQuery(value);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => void searchPlaces(value), 300);
    },
    [searchPlaces],
  );

  const reverseGeocode = useCallback(async (lng: number, lat: number): Promise<string> => {
    try {
      const url = `${GEOCODING_URL}/${lng},${lat}.json?types=poi,address,place&limit=1&language=vi&access_token=${MAPBOX_TOKEN}`;
      const json = await (await fetch(url)).json();
      return json.features?.[0]?.place_name ?? `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    } catch {
      return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    }
  }, []);

  const markJustSelected = () => {
    justSelectedRef.current = true;
    setTimeout(() => {
      justSelectedRef.current = false;
    }, 1000);
  };

  const handleSelectSuggestion = useCallback((place: PlaceSuggestion) => {
    setSelectedPlace(place);
    setSearchQuery(place.text);
    setSuggestions([]);
    setCurrentAddress(place.place_name);
    const [lng, lat] = place.center;
    setMapPosition({ lng, lat });
    setFlyVersion((v) => v + 1);
    markJustSelected();
  }, []);

  /** Called when the user finished moving the map under the centre pin. */
  const handleMapPositionChange = useCallback(
    async (pos: MapPosition) => {
      setMapPosition(pos);
      if (justSelectedRef.current) return;
      const address = await reverseGeocode(pos.lng, pos.lat);
      setCurrentAddress(address);
      setSelectedPlace(null);
    },
    [reverseGeocode],
  );

  const handleLocateUser = useCallback(async () => {
    setIsLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setMapPosition({ lng: coords.longitude, lat: coords.latitude });
      setFlyVersion((v) => v + 1);
      setCurrentAddress(await reverseGeocode(coords.longitude, coords.latitude));
    } catch (error) {
      console.warn("Locate user failed:", error);
    } finally {
      setIsLocating(false);
    }
  }, [reverseGeocode]);

  const clearSearch = useCallback(() => {
    setSearchQuery("");
    setSuggestions([]);
  }, []);

  return {
    searchQuery,
    suggestions,
    isSearching,
    selectedPlace,
    mapPosition,
    currentAddress,
    isLocating,
    flyVersion,
    reset,
    handleSearchChange,
    handleSelectSuggestion,
    handleMapPositionChange,
    handleLocateUser,
    clearSearch,
  };
}
