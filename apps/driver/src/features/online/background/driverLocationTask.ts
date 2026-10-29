import * as TaskManager from "expo-task-manager";
import * as Location from "expo-location";
import { DRIVER_LOCATION_CONFIG } from "@repo/config";
import {
  driverApi,
  ensureValidToken,
  type DriverLocationPoint,
} from "@repo/api";
import { useDriverStore } from "@repo/store";
import {
  filterLocationBatch,
  enqueueLocationPoints,
  getQueuedLocationPoints,
  removeQueuedPointsByTimestamps,
  canAttemptFlush,
  recordFlushSuccess,
  recordFlushFailure,
  clearLocationQueue,
} from "./driverLocationQueue";

interface TaskLocationPayload {
  locations?: Location.LocationObject[];
}

/**
 * Headless Background Task Executor for Driver Location Updates.
 * Runs in a separate JS context outside the React component tree when app is in background or screen is locked.
 *
 * CRITICAL PRIVACY & SECURITY RULES:
 * - NO raw coordinates logged to console.
 * - Stops immediately if driver is offline or auth is invalidated.
 * - Single-flight refresh token flow via SecureStore (AFTER_FIRST_UNLOCK).
 */
export async function driverLocationTaskExecutor({
  data,
  error,
}: TaskManager.TaskManagerTaskBody<TaskLocationPayload>): Promise<void> {
  if (error) {
    console.warn("[DriverLocationTask] TaskManager received error:", error.message);
    return;
  }

  // 1. Check driver state via pure Zustand getState() (accessible outside React tree)
  const isOnline = useDriverStore.getState().isOnline;
  if (!isOnline) {
    // Orphan execution or driver went offline while task was scheduled: clean up immediately
    try {
      const hasStarted = await Location.hasStartedLocationUpdatesAsync(
        DRIVER_LOCATION_CONFIG.TASK_NAME
      );
      if (hasStarted) {
        await Location.stopLocationUpdatesAsync(DRIVER_LOCATION_CONFIG.TASK_NAME);
      }
    } catch {
      // Ignore cleanup error
    }
    clearLocationQueue();
    return;
  }

  // 2. Parse incoming native location objects
  const rawLocations = data?.locations;
  if (!rawLocations || rawLocations.length === 0) {
    return;
  }

  const incomingPoints: DriverLocationPoint[] = rawLocations.map((loc) => ({
    latitude: loc.coords.latitude,
    longitude: loc.coords.longitude,
    accuracy: loc.coords.accuracy ?? 0,
    altitude: loc.coords.altitude,
    heading: loc.coords.heading,
    speed: loc.coords.speed,
    timestamp: loc.timestamp,
  }));

  // 3. Filter bad points (accuracy threshold, invalid bounds, duplicates, stale timestamps)
  const validPoints = filterLocationBatch(incomingPoints);
  if (validPoints.length > 0) {
    enqueueLocationPoints(validPoints);
  }

  // 4. Check backoff throttle before attempting network flush
  if (!canAttemptFlush()) {
    return;
  }

  // 5. Ensure authentication in background context
  try {
    const token = await ensureValidToken();
    if (!token) {
      console.warn("[DriverLocationTask] Auth refresh failed in background. Stopping location task.");
      // Stop task to prevent unauthenticated battery drain
      try {
        await Location.stopLocationUpdatesAsync(DRIVER_LOCATION_CONFIG.TASK_NAME);
      } catch {
        // Ignore stop error
      }
      useDriverStore.getState().setAuthFailedInBackground(true);
      useDriverStore.getState().setIsOnline(false);
      clearLocationQueue();
      return;
    }
  } catch (authError) {
    console.warn("[DriverLocationTask] Unrecoverable auth failure in background. Terminating service.");
    try {
      await Location.stopLocationUpdatesAsync(DRIVER_LOCATION_CONFIG.TASK_NAME);
    } catch {
      // Ignore stop error
    }
    useDriverStore.getState().setAuthFailedInBackground(true);
    useDriverStore.getState().setIsOnline(false);
    clearLocationQueue();
    return;
  }

  // 6. Flush queued points to backend via batch REST API
  const queuedPoints = getQueuedLocationPoints();
  if (queuedPoints.length === 0) {
    return;
  }

  // Flush up to 25 points per network request
  const batchToSend = queuedPoints.slice(0, 25);
  const timestampsToSend = batchToSend.map((pt) => pt.timestamp);

  try {
    const res = await driverApi.updateBatchLocations({
      locations: batchToSend,
      sentAt: Date.now(),
    });

    if (res && res.statusCode >= 200 && res.statusCode < 300) {
      recordFlushSuccess();
      removeQueuedPointsByTimestamps(timestampsToSend);
    } else {
      recordFlushFailure();
    }
  } catch (networkError: unknown) {
    // If backend explicitly returned 401 even after refresh attempt
    const status =
      typeof networkError === "object" &&
      networkError !== null &&
      "response" in networkError &&
      typeof (networkError as { response?: { status?: number } }).response?.status === "number"
        ? (networkError as { response: { status: number } }).response.status
        : null;

    if (status === 401) {
      console.warn("[DriverLocationTask] 401 Unauthorized during batch upload. Halting task.");
      try {
        await Location.stopLocationUpdatesAsync(DRIVER_LOCATION_CONFIG.TASK_NAME);
      } catch {
        // Ignore stop error
      }
      useDriverStore.getState().setAuthFailedInBackground(true);
      useDriverStore.getState().setIsOnline(false);
      clearLocationQueue();
      return;
    }

    // Network timeout or offline: record backoff, points safely retained in MMKV queue
    recordFlushFailure();
  }
}

// ==================== GLOBAL REGISTRATION ====================
// CRITICAL: defineTask MUST be called at top-level module scope before component lifecycle
if (!TaskManager.isTaskDefined(DRIVER_LOCATION_CONFIG.TASK_NAME)) {
  TaskManager.defineTask(
    DRIVER_LOCATION_CONFIG.TASK_NAME,
    driverLocationTaskExecutor
  );
}
