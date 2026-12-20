import { useCallback, useEffect, useRef, useState } from "react";
import * as Location from "expo-location";
import { getEnv, VIETNAM_COORDINATES } from "@repo/config";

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

/** A place as the search finds it. */
interface FoundPlace {
  geometry: { coordinates: [number, number] };
  properties: { mapbox_id: string; name: string; full_address?: string; place_formatted?: string };
}

/** Knows shops, schools and markets, which the geocoding below does not. 50 000 searches a month are free. */
const SEARCH_URL = "https://api.mapbox.com/search/searchbox/v1/forward";
const SEARCH_TYPES = "poi,address,street,neighborhood,locality,place,district";
const GEOCODING_URL = "https://api.mapbox.com/geocoding/v5/mapbox.places";

/** The same place is often there several times. */
function toSuggestions(found: FoundPlace[]): PlaceSuggestion[] {
  const byAddress = new Map<string, PlaceSuggestion>();
  for (const { geometry, properties } of found) {
    const { mapbox_id: id, name, full_address, place_formatted } = properties;
    const address = full_address || place_formatted || "";
    const place_name = !address || address.startsWith(name) ? address || name : `${name}, ${address}`;
    if (!byAddress.has(place_name))
      byAddress.set(place_name, { id, text: name, place_name, center: geometry.coordinates });
  }
  return [...byAddress.values()].slice(0, 6);
}

/** Where the phone was a moment ago is good enough to start with. */
const KNOWN_FOR_MS = 10 * 60_000;

/** About ten metres: a map that was sent to a place comes to rest almost on it. */
const isSamePlace = (a: MapPosition | undefined, b: MapPosition) =>
  !!a && Math.abs(a.lng - b.lng) < 1e-4 && Math.abs(a.lat - b.lat) < 1e-4;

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
  const lastQueryRef = useRef("");
  /** Places near it come first. */
  const nearRef = useRef(mapPosition);
  nearRef.current = mapPosition;
  /** The position that `currentAddress` is about. */
  const addressAtRef = useRef(initialAddress ? initialPosition : undefined);
  /** Counts what was asked of the map: where the phone is comes too late once something else has been. */
  const turnRef = useRef(0);
  /** The place the map was sent to, until a finger moves it. */
  const targetRef = useRef<MapPosition>();
  const isOpeningRef = useRef(false);
  /** Where the map came to rest before it was known where the phone is. */
  const restRef = useRef<MapPosition>();

  useEffect(
    () => () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    },
    [],
  );

  /** Whatever was under way leaves the map alone from now on. */
  const holdMap = useCallback(() => {
    turnRef.current += 1;
    targetRef.current = undefined;
    isOpeningRef.current = false;
    setIsLocating(false);
  }, []);

  const flyTo = useCallback((position: MapPosition) => {
    targetRef.current = position;
    setMapPosition(position);
    setFlyVersion((v) => v + 1);
  }, []);

  const reset = useCallback(
    (position?: MapPosition, address?: string) => {
      holdMap();
      setSearchQuery("");
      setSuggestions([]);
      setSelectedPlace(null);
      setMapPosition(position);
      setCurrentAddress(address ?? "");
      addressAtRef.current = address ? position : undefined;
    },
    [holdMap],
  );

  const searchPlaces = useCallback(async (text: string) => {
    const query = text.trim();
    lastQueryRef.current = query;
    if (query.length < 2) {
      setIsSearching(false);
      setSuggestions([]);
      return;
    }
    setIsSearching(true);
    try {
      const { lng, lat } = nearRef.current ?? {
        lng: VIETNAM_COORDINATES.HO_CHI_MINH.longitude,
        lat: VIETNAM_COORDINATES.HO_CHI_MINH.latitude,
      };
      const url = `${SEARCH_URL}?q=${encodeURIComponent(query.slice(0, 200))}&country=vn&language=vi&limit=10&types=${SEARCH_TYPES}&proximity=${lng},${lat}&access_token=${MAPBOX_TOKEN}`;
      const json = await (await fetch(url)).json();
      if (lastQueryRef.current === query) setSuggestions(toSuggestions(json.features ?? []));
    } catch (error) {
      console.warn("Search error:", error);
      if (lastQueryRef.current === query) setSuggestions([]);
    } finally {
      if (lastQueryRef.current === query) setIsSearching(false);
    }
  }, []);

  const handleSearchChange = useCallback(
    (value: string) => {
      setSearchQuery(value);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => void searchPlaces(value), 400);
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

  /** Asks for the address of a position; an answer that comes after the next question is left out. */
  const findAddress = useCallback(
    async (pos: MapPosition) => {
      addressAtRef.current = pos;
      const address = await reverseGeocode(pos.lng, pos.lat);
      if (addressAtRef.current === pos) setCurrentAddress(address);
    },
    [reverseGeocode],
  );

  const handleSelectSuggestion = useCallback(
    (place: PlaceSuggestion) => {
      holdMap();
      if (debounceRef.current) clearTimeout(debounceRef.current);
      lastQueryRef.current = "";
      setIsSearching(false);
      setSelectedPlace(place);
      setSearchQuery(place.text);
      setSuggestions([]);
      setCurrentAddress(place.place_name);
      const [lng, lat] = place.center;
      addressAtRef.current = { lng, lat };
      flyTo({ lng, lat });
    },
    [holdMap, flyTo],
  );

  /** Called when the map has come to rest under the centre pin. */
  const handleMapPositionChange = useCallback(
    async (pos: MapPosition) => {
      if (targetRef.current && isSamePlace(targetRef.current, pos)) targetRef.current = undefined;
      if (isSamePlace(addressAtRef.current, pos)) return;
      if (isOpeningRef.current) {
        restRef.current = pos;
        return;
      }
      if (targetRef.current) {
        // It was still opening when it was sent there. Once more, and what it shows then counts
        flyTo(targetRef.current);
        targetRef.current = undefined;
        return;
      }
      setMapPosition(pos);
      setSelectedPlace(null);
      await findAddress(pos);
    },
    [findAddress, flyTo],
  );

  const locate = useCallback(
    async (isOpening: boolean) => {
      turnRef.current += 1;
      const turn = turnRef.current;
      isOpeningRef.current = isOpening;
      restRef.current = undefined;
      setIsLocating(true);
      const go = ({ coords }: Location.LocationObject) => {
        const position = { lng: coords.longitude, lat: coords.latitude };
        if (turnRef.current !== turn || (isOpening && isSamePlace(addressAtRef.current, position))) return;
        flyTo(position);
        void findAddress(position);
      };
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") return;
        // At once to where it was a moment ago, for the exact place takes some seconds
        const known = isOpening ? await Location.getLastKnownPositionAsync({ maxAge: KNOWN_FOR_MS }) : null;
        if (known) go(known);
        go(await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }));
      } catch (error) {
        console.warn("Locate user failed:", error);
      } finally {
        if (turnRef.current === turn) {
          isOpeningRef.current = false;
          setIsLocating(false);
          if (restRef.current && !targetRef.current) void handleMapPositionChange(restRef.current);
        }
      }
    },
    [findAddress, flyTo, handleMapPositionChange],
  );
  const handleLocateUser = useCallback(() => locate(false), [locate]);
  /** When the map opens: to where the phone is, unless it is moved or something is chosen before that is known. */
  const startAtUser = useCallback(() => locate(true), [locate]);

  const clearSearch = useCallback(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    lastQueryRef.current = "";
    setIsSearching(false);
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
    startAtUser,
    holdMap,
    clearSearch,
  };
}
