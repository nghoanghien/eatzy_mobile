import { useEffect, useState } from "react";
import { AppState } from "react-native";
import * as Location from "expo-location";
import { isMockModeEnabled } from "@repo/api";
import { sileo } from "@repo/app-ui";
import { useDriverStore } from "@repo/store";
import { DriverLocationService } from "./services/DriverLocationService";

/** What the phone says about following the driver with the screen off. */
async function readAccess(): Promise<"granted" | "askable" | "blocked"> {
  const inUse = await Location.getForegroundPermissionsAsync();
  if (!inUse.granted) return inUse.canAskAgain ? "askable" : "blocked";
  const always = await Location.getBackgroundPermissionsAsync();
  return always.granted ? "granted" : always.canAskAgain ? "askable" : "blocked";
}

/**
 * Keeps sending the position while the phone is locked or another app is open, for as long as the driver is online.
 * The stores want it explained before the phone asks: `isExplaining` is when to do that.
 */
export function useBackgroundLocation(isOnline: boolean, hasOrder: boolean) {
  const [isExplaining, setIsExplaining] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const isReal = !isMockModeEnabled();
  const mode = hasOrder ? "on_delivery" : "online_idle";

  useEffect(() => {
    if (!isReal) return;
    if (!isOnline) {
      setIsExplaining(false);
      void DriverLocationService.stop();
      return;
    }
    let isOver = false;
    const start = async () => {
      if (isOver) return;
      if ((await readAccess()) === "granted" && !isOver) {
        setIsExplaining(false);
        await DriverLocationService.setMode(mode);
      }
    };
    void start();
    // Back from the settings of the phone
    const sub = AppState.addEventListener("change", (state) => state === "active" && void start());
    return () => {
      isOver = true;
      sub.remove();
    };
  }, [isReal, isOnline, mode]);

  // Once each time that the driver goes online
  useEffect(() => {
    if (!isReal || !isOnline) return;
    readAccess()
      .then((access) => {
        setIsBlocked(access === "blocked");
        setIsExplaining(access !== "granted");
      })
      .catch(() => {});
  }, [isReal, isOnline]);

  const hasLostSession = useDriverStore((s) => s.authFailedInBackground);
  const clearLostSession = useDriverStore((s) => s.clearAuthFailedInBackground);
  useEffect(() => {
    if (!hasLostSession) return;
    sileo.warning({
      title: "You were signed out",
      description: "Your session ended while the app was closed. Sign in again to take orders.",
      duration: 8000,
    });
    clearLostSession();
  }, [hasLostSession, clearLostSession]);

  const agree = async () => {
    setIsExplaining(false);
    const inUse = await Location.requestForegroundPermissionsAsync();
    if (!inUse.granted) return;
    const always = await Location.requestBackgroundPermissionsAsync();
    if (always.granted) await DriverLocationService.start(mode);
  };

  return { isExplaining, isBlocked, agree, later: () => setIsExplaining(false) };
}
