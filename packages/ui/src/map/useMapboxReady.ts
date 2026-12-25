import { useEffect, useState } from "react";
import { getEnv } from "@repo/config";
import Mapbox, { isMapboxNativeAvailable } from "./mapboxModule";
import { isMapboxToken } from "./utils/mapUtils";

export type MapboxStatus = "loading" | "ready" | "unavailable";

let activeToken: string | null = null;

/**
 * Creating a native map before Mapbox has a token crashes the whole app, so a `MapView` may only be
 * rendered once this returns "ready". "unavailable": no native module, or no real token in the env.
 */
export function useMapboxReady(customToken?: string): MapboxStatus {
  const token = customToken || getEnv().EXPO_PUBLIC_MAPBOX_PUBLIC_TOKEN || "";
  const isUsable = isMapboxNativeAvailable() && isMapboxToken(token);
  const [readyToken, setReadyToken] = useState(activeToken);

  useEffect(() => {
    if (!isUsable || activeToken === token) return;
    let isMounted = true;
    Promise.resolve(Mapbox.setAccessToken(token))
      .then(() => {
        activeToken = token;
        if (isMounted) setReadyToken(token);
      })
      .catch((err: unknown) => console.warn("Mapbox.setAccessToken failed:", err));
    return () => {
      isMounted = false;
    };
  }, [isUsable, token]);

  if (!isUsable) return "unavailable";
  return readyToken === token || activeToken === token ? "ready" : "loading";
}
