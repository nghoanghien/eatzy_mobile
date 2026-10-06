import * as Location from "expo-location";
import { DRIVER_LOCATION_CONFIG, type DriverLocationMode } from "@repo/config";
import { clearLocationQueue } from "../background/driverLocationQueue";

let currentServiceMode: DriverLocationMode = "online_idle";

/**
 * Pure TypeScript service to manage native background location updates.
 * Independent of React UI components; can be invoked from hooks, app lifecycle, or auth guards.
 */
export class DriverLocationService {
  /**
   * Check if native background location task is currently running.
   */
  static async isRunning(): Promise<boolean> {
    try {
      return await Location.hasStartedLocationUpdatesAsync(
        DRIVER_LOCATION_CONFIG.TASK_NAME
      );
    } catch {
      return false;
    }
  }

  /**
   * Get the current active mode ('online_idle' or 'on_delivery').
   */
  static getCurrentMode(): DriverLocationMode {
    return currentServiceMode;
  }

  /**
   * Start native background location updates with the requested mode.
   * Respects Android Foreground Service requirements and iOS Automotive Navigation settings.
   */
  static async start(mode: DriverLocationMode = "online_idle"): Promise<boolean> {
    try {
      currentServiceMode = mode;
      const modeConfig = DRIVER_LOCATION_CONFIG.MODES[mode];

      // Verify foreground & background permissions prior to starting native service
      const fgStatus = await Location.getForegroundPermissionsAsync();
      if (!fgStatus.granted) {
        return false;
      }

      const bgStatus = await Location.getBackgroundPermissionsAsync();
      if (!bgStatus.granted) {
        // Background permission missing: can still run while foregrounded, but native startLocationUpdatesAsync requires background
        return false;
      }

      // Check if already running to avoid redundant registration
      const isAlreadyRunning = await this.isRunning();
      if (isAlreadyRunning) {
        // Re-configure by stopping and re-starting with updated accuracy/intervals
        await Location.stopLocationUpdatesAsync(DRIVER_LOCATION_CONFIG.TASK_NAME);
      }

      await Location.startLocationUpdatesAsync(DRIVER_LOCATION_CONFIG.TASK_NAME, {
        accuracy: modeConfig.accuracy,
        timeInterval: modeConfig.timeInterval,
        distanceInterval: modeConfig.distanceInterval,
        deferredUpdatesInterval: modeConfig.deferredUpdatesInterval,
        deferredUpdatesDistance: modeConfig.deferredUpdatesDistance,
        // iOS: AutomotiveNavigation ensures GPS stays responsive when vehicle moves
        activityType: Location.ActivityType.AutomotiveNavigation,
        // iOS: Never pause updates automatically while driver is on duty
        pausesUpdatesAutomatically: false,
        // iOS: Display blue pill / bar indicator to be transparent with driver
        showsBackgroundLocationIndicator: true,
        // Android: Persistent Foreground Service with sticky notification
        foregroundService: {
          notificationTitle: modeConfig.notificationTitle,
          notificationBody: modeConfig.notificationBody,
          notificationColor: "#84CC16", // Eatzy Lime branding
        },
      });

      return true;
    } catch (error) {
      console.warn("[DriverLocationService] Failed to start location updates:", error);
      return false;
    }
  }

  /**
   * Switch mode dynamically without restarting from scratch if not necessary.
   */
  static async setMode(mode: DriverLocationMode): Promise<boolean> {
    if (currentServiceMode === mode) {
      const running = await this.isRunning();
      if (running) return true;
    }
    return this.start(mode);
  }

  /**
   * Stop background location updates and purge temporary queue.
   */
  static async stop(): Promise<void> {
    try {
      const running = await this.isRunning();
      if (running) {
        await Location.stopLocationUpdatesAsync(DRIVER_LOCATION_CONFIG.TASK_NAME);
      }
    } catch (error) {
      console.warn("[DriverLocationService] Failed to stop location updates:", error);
    } finally {
      clearLocationQueue();
    }
  }

  /**
   * Startup reconciliation: ensures native task matches stored online status.
   * Cleans up orphan tasks left running if app crashed or was killed while offline.
   */
  static async reconcileStartup(
    isOnline: boolean,
    hasActiveOrder: boolean = false
  ): Promise<void> {
    try {
      const isActuallyRunning = await this.isRunning();

      if (!isOnline && isActuallyRunning) {
        // Orphan task running while driver is offline: kill it immediately
        await this.stop();
      } else if (isOnline && !isActuallyRunning) {
        // Driver is online but task was stopped (e.g. system reboot): restart
        const targetMode: DriverLocationMode = hasActiveOrder
          ? "on_delivery"
          : "online_idle";
        await this.start(targetMode);
      }
    } catch (error) {
      console.warn("[DriverLocationService] Error during startup reconciliation:", error);
    }
  }
}
