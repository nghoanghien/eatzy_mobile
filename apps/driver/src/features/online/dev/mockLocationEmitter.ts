import type { DriverLocationPoint } from "@repo/api";
import { enqueueLocationPoints } from "../background/driverLocationQueue";

// Realistic simulated delivery route in Ho Chi Minh City (District 1 -> Binh Thanh)
const HCMC_ROUTE_COORDINATES: Array<{ lat: number; lng: number; heading: number }> = [
  { lat: 10.7769, lng: 106.7009, heading: 45 },  // Pasteur, Ben Nghe, D1
  { lat: 10.7812, lng: 106.7028, heading: 40 },  // Le Duan / Pasteur
  { lat: 10.7871, lng: 106.7042, heading: 30 },  // Dien Bien Phu, Da Kao, D1
  { lat: 10.7925, lng: 106.7118, heading: 50 },  // Dien Bien Phu bridge, Binh Thanh
  { lat: 10.7968, lng: 106.7214, heading: 60 },  // Landmark 81 / Nguyen Huu Canh
  { lat: 10.7932, lng: 106.7235, heading: 140 }, // Central Park Park 3
];

let intervalTimer: NodeJS.Timeout | null = null;
let currentRouteIndex = 0;

/**
 * Dev-only simulated GPS waypoint emitter along realistic HCMC route.
 * Strictly stripped or disabled in production (__DEV__ === false).
 */
export const mockLocationEmitter = {
  isRunning(): boolean {
    return intervalTimer !== null;
  },

  start(intervalMs: number = 5000): void {
    if (!__DEV__) {
      return;
    }

    if (intervalTimer) {
      clearInterval(intervalTimer);
    }

    currentRouteIndex = 0;

    intervalTimer = setInterval(() => {
      const coord = HCMC_ROUTE_COORDINATES[currentRouteIndex];
      if (!coord) return;

      const mockPoint: DriverLocationPoint = {
        latitude: coord.lat,
        longitude: coord.lng,
        accuracy: 12.5, // 12.5m GPS accuracy
        altitude: 10,
        heading: coord.heading,
        speed: 8.5, // ~30 km/h
        timestamp: Date.now(),
      };

      // Push to the same queue processed by background task
      enqueueLocationPoints([mockPoint]);

      currentRouteIndex = (currentRouteIndex + 1) % HCMC_ROUTE_COORDINATES.length;
    }, intervalMs);
  },

  stop(): void {
    if (intervalTimer) {
      clearInterval(intervalTimer);
      intervalTimer = null;
    }
  },
};
