export type LngLat = [number, number]; // [longitude, latitude]

/**
 * Calculate bearing/heading in degrees (0 - 360) from start point to end point
 */
export function calculateBearing(start: LngLat, end: LngLat): number {
  const startLng = (start[0] * Math.PI) / 180;
  const startLat = (start[1] * Math.PI) / 180;
  const endLng = (end[0] * Math.PI) / 180;
  const endLat = (end[1] * Math.PI) / 180;

  const y = Math.sin(endLng - startLng) * Math.cos(endLat);
  const x =
    Math.cos(startLat) * Math.sin(endLat) -
    Math.sin(startLat) * Math.cos(endLat) * Math.cos(endLng - startLng);

  const radians = Math.atan2(y, x);
  const degrees = (radians * 180) / Math.PI;

  return (degrees + 360) % 360;
}

/**
 * Linear interpolation between two coordinates
 * @param fraction 0.0 (start) to 1.0 (end)
 */
export function interpolatePosition(start: LngLat, end: LngLat, fraction: number): LngLat {
  const clampedFraction = Math.max(0, Math.min(1, fraction));
  const lng = start[0] + (end[0] - start[0]) * clampedFraction;
  const lat = start[1] + (end[1] - start[1]) * clampedFraction;
  return [Number(lng.toFixed(6)), Number(lat.toFixed(6))];
}

export interface CameraPadding {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface MapBoundsResult {
  ne: LngLat;
  sw: LngLat;
  paddingTop: number;
  paddingBottom: number;
  paddingLeft: number;
  paddingRight: number;
}

/**
 * Compute bounding box from a list of [lng, lat] points with safe padding
 */
export function calculateCameraBounds(
  points: LngLat[],
  padding: CameraPadding = { top: 60, bottom: 120, left: 40, right: 40 }
): MapBoundsResult | null {
  if (!points || points.length === 0) return null;

  let minLng = points[0]![0];
  let maxLng = points[0]![0];
  let minLat = points[0]![1];
  let maxLat = points[0]![1];

  for (const [lng, lat] of points) {
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }

  // If all points are identical, create a small artificial bounding box
  if (minLng === maxLng && minLat === maxLat) {
    const delta = 0.005;
    return {
      ne: [Number((maxLng + delta).toFixed(6)), Number((maxLat + delta).toFixed(6))],
      sw: [Number((minLng - delta).toFixed(6)), Number((minLat - delta).toFixed(6))],
      paddingTop: padding.top,
      paddingBottom: padding.bottom,
      paddingLeft: padding.left,
      paddingRight: padding.right,
    };
  }

  return {
    ne: [maxLng, maxLat],
    sw: [minLng, minLat],
    paddingTop: padding.top,
    paddingBottom: padding.bottom,
    paddingLeft: padding.left,
    paddingRight: padding.right,
  };
}

/**
 * Format meter distance into localized Vietnamese text
 */
export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}

/**
 * Format duration in seconds into localized Vietnamese text
 */
export function formatDuration(seconds: number): string {
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) {
    return `${minutes} phút`;
  }
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}h ${remainingMinutes}p`;
}

/** A real Mapbox public token, not a placeholder such as `pk.your_mapbox_token`. */
export function isMapboxToken(token: string): boolean {
  return /^pk\.[\w-]{20,}\.[\w-]{10,}$/.test(token.trim());
}
