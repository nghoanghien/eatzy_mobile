import { useEffect } from "react";
import { Linking } from "react-native";
import * as Location from "expo-location";
import { create } from "zustand";
import { SAMPLE_DRIVER_PLACE, isMockModeEnabled } from "@repo/api";
import { sileo } from "@repo/app-ui";
import { DRIVER_LOCATION_CONFIG } from "@repo/config";

interface Place {
  latitude: number;
  longitude: number;
}

interface PositionState {
  place: Place | null;
  /** The phone may not tell where it is. */
  isRefused: boolean;
}

export const useDriverPosition = create<PositionState>(() => ({ place: null, isRefused: false }));

/** A vague position is only better than none. */
export const keepPosition = ({ coords }: Location.LocationObject) => {
  const isVague = (coords.accuracy ?? 0) > DRIVER_LOCATION_CONFIG.ACCURACY_THRESHOLD_METERS;
  if (isVague && useDriverPosition.getState().place) return;
  useDriverPosition.setState({
    place: { latitude: coords.latitude, longitude: coords.longitude },
    isRefused: false,
  });
};

/** Follows the phone while the app is on screen. Mounted once; the sample data has a place of its own. */
export function useFollowPosition() {
  const isRefused = useDriverPosition((s) => s.isRefused);
  useEffect(() => {
    if (isMockModeEnabled()) {
      useDriverPosition.setState({ place: SAMPLE_DRIVER_PLACE });
      return;
    }
    if (isRefused) return;
    let watch: Location.LocationSubscription | null = null;
    let isOver = false;
    const start = async () => {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (isOver) return;
      if (!granted) return useDriverPosition.setState({ isRefused: true });
      const last = await Location.getLastKnownPositionAsync({ maxAge: 60_000 });
      if (last && !isOver) keepPosition(last);
      const next = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, timeInterval: 5_000, distanceInterval: 10 },
        keepPosition,
      );
      if (isOver) next.remove();
      else watch = next;
    };
    start().catch(() => {});
    return () => {
      isOver = true;
      watch?.remove();
    };
  }, [isRefused]);
}

/** The button on the map: asks the phone again, and says what to do when it may not tell. */
export async function locateAgain() {
  if (isMockModeEnabled()) return;
  try {
    const { granted, canAskAgain } = await Location.requestForegroundPermissionsAsync();
    if (!granted) {
      // The phone does not ask a second time: only its settings can change it
      if (!canAskAgain) return void Linking.openSettings();
      sileo.warning({
        title: "Location is off",
        description: "Allow Eatzy Driver to use your location to see the orders near you.",
      });
      return;
    }
    keepPosition(await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
  } catch {
    sileo.warning({ title: "No position yet", description: "Turn on the location of your phone and try again." });
  }
}
