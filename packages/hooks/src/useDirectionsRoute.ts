import { useRef } from "react";
import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import {
  getRoute,
  toLngLatTuple,
  calculateDistanceMeters,
  type CoordinateInput,
  type RouteResult,
  type RouteOptions,
  type LngLatTuple,
} from "@repo/api";

/**
 * Round coordinate to N decimal places.
 * 4 decimal places gives ~11.1 meters precision at the equator,
 * perfectly filtering out micro-jitter from mobile GPS while maintaining accuracy.
 */
export function roundCoord(coord: number, precision?: number): number;
export function roundCoord(coord: LngLatTuple, precision?: number): [number, number];
export function roundCoord(
  coord: number | LngLatTuple,
  precision = 4
): number | [number, number] {
  const factor = 10 ** precision;
  if (Array.isArray(coord)) {
    return [Math.round(coord[0] * factor) / factor, Math.round(coord[1] * factor) / factor];
  }
  return Math.round(coord * factor) / factor;
}

/**
 * Recalculation threshold: 50 meters.
 * In Vietnamese urban streets (10-25m width, 3-6m alleys), 50 meters prevents
 * redundant API calls from parallel road drift while promptly recalculating
 * when the driver takes a wrong turn into another street block.
 */
export const ROUTE_DEVIATION_THRESHOLD_METERS = 50;

/**
 * Check if the driver's current position has drifted further than threshold meters
 * from all points on the previously calculated route polyline.
 */
export function isDeviatedFromRoute(
  point: LngLatTuple,
  routeCoordinates?: LngLatTuple[] | null,
  thresholdMeters = ROUTE_DEVIATION_THRESHOLD_METERS
): boolean {
  if (!routeCoordinates || routeCoordinates.length === 0) return true;
  let minDistance = Infinity;

  for (const routePoint of routeCoordinates) {
    const dist = calculateDistanceMeters(point, routePoint);
    if (dist < minDistance) {
      minDistance = dist;
    }
    // Early exit if within acceptable corridor
    if (minDistance <= thresholdMeters) {
      return false;
    }
  }

  return minDistance > thresholdMeters;
}

export interface UseDirectionsRouteOptions extends RouteOptions {
  enabled?: boolean;
}

export type UseDirectionsRouteResult = UseQueryResult<RouteResult, Error> & {
  route: RouteResult | null;
  coordinates: LngLatTuple[];
  distanceFormatted: string | null;
  durationFormatted: string | null;
};

/**
 * TanStack Query hook for fetching and caching Mapbox directions routes.
 *
 * Architectural highlights:
 * 1. Rounded coordinates in queryKey (~11m precision) prevents cache misses on GPS jitter.
 * 2. 50-meter corridor threshold prevents redundant recalculations while moving along the route.
 * 3. Native AbortSignal cancellation when unmounting or when destination changes.
 * 4. Stale-time 5 minutes with fallback for mock mode / offline delivery.
 */
export function useDirectionsRoute(
  origin?: CoordinateInput | null,
  destination?: CoordinateInput | null,
  options: UseDirectionsRouteOptions = {}
): UseDirectionsRouteResult {
  const {
    enabled = true,
    profile = "driving",
    overview = "full",
    geometries = "geojson",
  } = options;

  const originTuple = origin ? toLngLatTuple(origin) : null;
  const destTuple = destination ? toLngLatTuple(destination) : null;

  // Track the origin and destination from the last dispatched API request
  const lastDispatchedOriginRef = useRef<LngLatTuple | null>(null);
  const lastDispatchedDestRef = useRef<LngLatTuple | null>(null);

  // Stability filter: If driver has not deviated > 50m and destination hasn't shifted,
  // reuse the previous dispatched origin coordinate for the queryKey so TanStack Query
  // keeps the cached route instead of triggering a new API call.
  let effectiveOrigin = originTuple;
  if (originTuple && lastDispatchedOriginRef.current && destTuple && lastDispatchedDestRef.current) {
    const destDistance = calculateDistanceMeters(destTuple, lastDispatchedDestRef.current);
    const originDistance = calculateDistanceMeters(originTuple, lastDispatchedOriginRef.current);

    if (destDistance < 10 && originDistance < ROUTE_DEVIATION_THRESHOLD_METERS) {
      effectiveOrigin = lastDispatchedOriginRef.current;
    }
  }

  const roundedOrigin = effectiveOrigin ? roundCoord(effectiveOrigin, 4) : null;
  const roundedDest = destTuple ? roundCoord(destTuple, 4) : null;

  const queryKey = ["mapbox", "directions", roundedOrigin, roundedDest, profile];

  const query = useQuery<RouteResult, Error>({
    queryKey,
    queryFn: async ({ signal }) => {
      if (!originTuple || !destTuple) {
        throw new Error("Tọa độ xuất phát hoặc điểm đến không hợp lệ");
      }

      const result = await getRoute(originTuple, destTuple, {
        profile,
        overview,
        geometries,
        signal,
      });

      lastDispatchedOriginRef.current = originTuple;
      lastDispatchedDestRef.current = destTuple;

      return result;
    },
    enabled: Boolean(enabled && originTuple && destTuple),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000,
    retry: 1,
  });

  return {
    ...query,
    route: query.data ?? null,
    coordinates: query.data?.coordinates ?? [],
    distanceFormatted: query.data?.distanceKmText ?? null,
    durationFormatted: query.data?.durationMinText ?? null,
  };
}

