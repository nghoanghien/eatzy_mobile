import { getEnv } from "@repo/config";

/**
 * Mapbox public token used for Geocoding / Directions REST calls.
 * Provided through EXPO_PUBLIC_MAPBOX_PUBLIC_TOKEN (see .env.example).
 */
export const MAPBOX_TOKEN: string = getEnv().EXPO_PUBLIC_MAPBOX_PUBLIC_TOKEN;
