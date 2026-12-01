import { useCallback, useRef } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";
import { onlineManager } from "@tanstack/react-query";
import { FocusedReads } from "../../services/restaurant-sync/focusedReads";
/** News of the store also comes over the socket. Each read keeps the phone busy, and a tap has to wait meanwhile. */
const EVERY_MS = 30_000;

export function useFocusedReads(
  enabled: boolean,
  epoch: number,
  read: () => Promise<unknown>,
) {
  const latest = useRef(read);
  latest.current = read;
  useFocusEffect(
    useCallback(() => {
      if (!enabled) return;
      const controller = new FocusedReads(() => latest.current(), undefined, EVERY_MS);
      const update = () =>
        controller.setActive(
          AppState.currentState === "active" && onlineManager.isOnline(),
        );
      const app = AppState.addEventListener("change", update);
      const online = onlineManager.subscribe(update);
      update();
      return () => {
        controller.stop();
        app.remove();
        online();
      };
    }, [enabled, epoch]),
  );
}
