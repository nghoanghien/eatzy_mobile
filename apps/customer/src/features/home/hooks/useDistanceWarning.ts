import { useEffect, useState } from "react";
import { useLater } from "@repo/app-ui";
import { useUserLocation } from "@repo/hooks";
import { PLACEHOLDER_ADDRESS } from "@/features/location";
import { getRouteDistance } from "@/features/location/utils";
import { MAPBOX_TOKEN } from "@/shared/config/mapbox";
import { useDeliveryLocationStore } from "@/store/deliveryLocationStore";

/** In metres, by road. */
const FAR = 400;
/** The page is looked at first. */
const DELAY_MS = 1000;

/**
 * How far the chosen address is from where the user is, once for each address, or `null` as long as there is nothing to
 * warn about. `isReady`: the page has loaded and is the one on the screen.
 */
export function useDistanceWarning(isReady: boolean) {
  const { location, isLoading, isFallback } = useUserLocation();
  const { latitude, longitude } = location;
  // Until the phone knows where it is, that location is the middle of the city: every address was far from there
  const isLocated = !isLoading && !isFallback;
  const chosen = useDeliveryLocationStore((s) => s.selectedLocation);
  const isNamed = chosen !== null && chosen.address !== PLACEHOLDER_ADDRESS;
  const to = chosen ? `${chosen.latitude},${chosen.longitude}` : "";
  const [checked, setChecked] = useState<{ to: string; distance: number | null } | null>(null);

  const isDue = isReady && isLocated && isNamed && checked?.to !== to;
  useEffect(() => {
    if (!isDue) return;
    let isStale = false;
    const [lat = 0, lng = 0] = to.split(",").map(Number);
    void getRouteDistance({ lat: latitude, lng: longitude }, { lat, lng }, MAPBOX_TOKEN).then((distance) => {
      if (!isStale) setChecked({ to, distance });
    });
    return () => {
      isStale = true;
    };
  }, [isDue, to, latitude, longitude]);

  const isFar = isReady && checked?.to === to && (checked.distance ?? 0) > FAR;
  const isTime = useLater(DELAY_MS, isFar);
  return {
    distance: isFar && isTime ? checked.distance : null,
    dismiss: () => setChecked({ to, distance: null }),
  };
}
