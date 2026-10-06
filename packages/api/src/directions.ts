import axios from "axios";
import { getEnv } from "@repo/config";
import { isMockModeEnabled } from "./http";

export interface LatLngCoordinate {
  latitude: number;
  longitude: number;
}

export type LngLatTuple = [number, number]; // [longitude, latitude]

export type CoordinateInput = LatLngCoordinate | LngLatTuple;

export interface RouteOptions {
  /**
   * Routing profile.
   * Note: Mapbox does not provide a dedicated "motorcycle" profile.
   * "driving" (or "driving-traffic") is the closest industry standard for delivery in SE Asia.
   */
  profile?: "driving" | "walking" | "cycling";
  overview?: "full" | "simplified";
  geometries?: "geojson";
  accessToken?: string;
  signal?: AbortSignal;
}

export interface RouteResult {
  coordinates: LngLatTuple[]; // GeoJSON [ [lng, lat], ... ]
  distanceMeters: number;
  durationSeconds: number;
  distanceKmText: string;
  durationMinText: string;
  profile: string;
}

/** Normalize input coordinate to [longitude, latitude] tuple */
export function toLngLatTuple(coord: CoordinateInput): LngLatTuple {
  if (Array.isArray(coord)) {
    return [coord[0], coord[1]];
  }
  return [coord.longitude, coord.latitude];
}

/** Haversine formula to compute distance in meters between two [lng, lat] points */
export function calculateDistanceMeters(p1: LngLatTuple, p2: LngLatTuple): number {
  const R = 6371e3; // Earth radius in meters
  const lat1 = (p1[1] * Math.PI) / 180;
  const lat2 = (p2[1] * Math.PI) / 180;
  const deltaLat = ((p2[1] - p1[1]) * Math.PI) / 180;
  const deltaLng = ((p2[0] - p1[0]) * Math.PI) / 180;

  const a =
    Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c);
}

/** Generate a realistic curved polyline connecting origin to destination for mock mode */
export function getMockRoute(
  origin: LngLatTuple,
  destination: LngLatTuple,
  profile: string = "mapbox/driving"
): RouteResult {
  const distanceMeters = calculateDistanceMeters(origin, destination);
  // Average motorbike speed in VN cities: ~24 km/h -> 400 meters/min
  const durationSeconds = Math.max(60, Math.round((distanceMeters / 400) * 60));

  // Generate intermediate points simulating city road turns
  const steps = 12;
  const coordinates: LngLatTuple[] = [];

  for (let i = 0; i <= steps; i++) {
    const fraction = i / steps;
    // Base linear interpolation
    let lng = origin[0] + (destination[0] - origin[0]) * fraction;
    let lat = origin[1] + (destination[1] - origin[1]) * fraction;

    // Add gentle street zig-zag curve between endpoints
    if (i > 0 && i < steps) {
      const curve = Math.sin(fraction * Math.PI) * 0.0015;
      lng += (i % 2 === 0 ? 1 : -1) * curve;
      lat += (i % 3 === 0 ? 1 : -0.5) * curve * 0.8;
    }

    coordinates.push([Number(lng.toFixed(6)), Number(lat.toFixed(6))]);
  }

  return {
    coordinates,
    distanceMeters,
    durationSeconds,
    distanceKmText: `${(distanceMeters / 1000).toFixed(1)} km`,
    durationMinText: `${Math.ceil(durationSeconds / 60)} phút`,
    profile,
  };
}

/**
 * Fetch driving directions from Mapbox Directions API or realistic mock fallback
 */
export async function getRoute(
  origin: CoordinateInput,
  destination: CoordinateInput,
  options: RouteOptions = {}
): Promise<RouteResult> {
  const {
    profile = "driving",
    overview = "full",
    geometries = "geojson",
    accessToken: customToken,
    signal,
  } = options;

  if (signal?.aborted) {
    const abortErr = new Error("This operation was aborted");
    abortErr.name = "AbortError";
    throw abortErr;
  }

  const originLngLat = toLngLatTuple(origin);
  const destLngLat = toLngLatTuple(destination);

  const env = getEnv();
  const token = customToken !== undefined ? customToken : env.EXPO_PUBLIC_MAPBOX_PUBLIC_TOKEN;

  // Use mock route if mock mode is explicitly enabled or token is not provided
  if ((isMockModeEnabled() && (!token || token.includes("demo"))) || !token) {
    return getMockRoute(originLngLat, destLngLat, `mapbox/${profile}`);
  }

  const coordsString = `${originLngLat[0]},${originLngLat[1]};${destLngLat[0]},${destLngLat[1]}`;
  const url = `https://api.mapbox.com/directions/v5/mapbox/${profile}/${coordsString}?overview=${overview}&geometries=${geometries}&access_token=${token}`;

  try {
    const res = await axios.get(url, { signal });
    const data = res.data;

    if (data.routes && data.routes.length > 0) {
      const primaryRoute = data.routes[0];
      const distanceMeters = Math.round(primaryRoute.distance);
      const durationSeconds = Math.round(primaryRoute.duration);

      return {
        coordinates: primaryRoute.geometry.coordinates as LngLatTuple[],
        distanceMeters,
        durationSeconds,
        distanceKmText: `${(distanceMeters / 1000).toFixed(1)} km`,
        durationMinText: `${Math.ceil(durationSeconds / 60)} phút`,
        profile: `mapbox/${profile}`,
      };
    }

    throw new Error(data.message || "Không tìm thấy tuyến đường khả dụng.");
  } catch (error) {
    if (axios.isCancel(error) || (error as Error).name === "AbortError") {
      throw error;
    }

    // Gracefully fall back to mock route if backend/network error occurs during dev
    if (isMockModeEnabled()) {
      return getMockRoute(originLngLat, destLngLat, `mapbox/${profile}`);
    }

    throw error;
  }
}
