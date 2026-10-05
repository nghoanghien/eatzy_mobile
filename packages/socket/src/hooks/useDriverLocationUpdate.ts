import { useEffect, useRef, useCallback } from "react";
import { useSocket } from "../SocketProvider";

export interface DriverCoordinate {
  latitude: number;
  longitude: number;
}

/**
 * Hook to share driver's live position with the server via WebSocket.
 * Used by the Driver App to ensure they are searchable by radius for orders.
 *
 * @param isAvailable True if driver is in AVAILABLE status
 * @param currentLocation Live coordinates (from expo-location or GPS)
 * @param intervalMs How often to push position (default: 20 seconds)
 */
export function useDriverLocationUpdate(
  isAvailable: boolean,
  currentLocation?: DriverCoordinate | null,
  intervalMs = 20000
) {
  const { publish, connected } = useSocket();
  const lastPositionRef = useRef<DriverCoordinate | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Sync ref with incoming live coordinate prop
  useEffect(() => {
    if (currentLocation) {
      lastPositionRef.current = currentLocation;
    }
  }, [currentLocation]);

  useEffect(() => {
    if (!isAvailable || !connected) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    // Publish current coordinate periodically
    intervalRef.current = setInterval(() => {
      const pos = lastPositionRef.current;
      if (pos) {
        const payload = {
          latitude: pos.latitude,
          longitude: pos.longitude,
          timestamp: new Date().toISOString(),
        };

        publish("/app/driver/location", payload);
        console.info(`📍 [Socket] Đã đẩy vị trí tài xế lên Server: ${pos.latitude}, ${pos.longitude}`);
      }
    }, intervalMs);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isAvailable, connected, publish, intervalMs]);

  // Manual trigger to force immediate location publish
  const forceUpdate = useCallback(
    (customCoord?: DriverCoordinate) => {
      const coord = customCoord || lastPositionRef.current;
      if (!coord || !connected) return;

      const payload = {
        latitude: coord.latitude,
        longitude: coord.longitude,
        timestamp: new Date().toISOString(),
      };
      publish("/app/driver/location", payload);
    },
    [publish, connected]
  );

  return { forceUpdate };
}
