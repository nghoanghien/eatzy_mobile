import { createStorage } from "@repo/store";
import { DRIVER_LOCATION_CONFIG } from "@repo/config";
import type { DriverLocationPoint } from "@repo/api";

const QUEUE_STORAGE_KEY = "eatzy_driver_location_points";
const BACKOFF_STORAGE_KEY = "eatzy_driver_location_backoff";

interface BackoffState {
  failureCount: number;
  nextAttemptTime: number;
}

const queueStorage = createStorage(DRIVER_LOCATION_CONFIG.STORAGE_ID);

/**
 * Validates a single location point based on geographical bounds, accuracy, and freshness.
 * CRITICAL: Does NOT log coordinates to console to respect user privacy.
 */
export function isValidLocationPoint(
  point: DriverLocationPoint,
  lastAcceptedTimestamp?: number,
  now: number = Date.now()
): boolean {
  if (!point) return false;

  const { latitude, longitude, accuracy, timestamp } = point;

  // 1. Boundary check: valid WGS-84 coordinates
  if (
    typeof latitude !== "number" ||
    typeof longitude !== "number" ||
    Number.isNaN(latitude) ||
    Number.isNaN(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return false;
  }

  // Eliminate (0, 0) island / null-island glitch
  if (latitude === 0 && longitude === 0) {
    return false;
  }

  // 2. Accuracy check: must be positive and within threshold
  if (
    typeof accuracy !== "number" ||
    Number.isNaN(accuracy) ||
    accuracy <= 0 ||
    accuracy > DRIVER_LOCATION_CONFIG.ACCURACY_THRESHOLD_METERS
  ) {
    return false;
  }

  // 3. Timestamp check: valid number, not in the future (5s clock skew allowed), not too old
  if (typeof timestamp !== "number" || Number.isNaN(timestamp) || timestamp <= 0) {
    return false;
  }

  const ageMs = now - timestamp;
  if (ageMs > DRIVER_LOCATION_CONFIG.MAX_POINT_AGE_MS) {
    // Stale point older than 30 minutes
    return false;
  }

  if (timestamp > now + 5000) {
    // Timestamp from the future beyond clock skew tolerance
    return false;
  }

  // 4. Duplicate timestamp check
  if (lastAcceptedTimestamp && timestamp <= lastAcceptedTimestamp) {
    return false;
  }

  return true;
}

/**
 * Filter an incoming array of raw points, stripping bad points and duplicates.
 */
export function filterLocationBatch(
  points: DriverLocationPoint[],
  lastKnownTimestamp?: number,
  now: number = Date.now()
): DriverLocationPoint[] {
  const validPoints: DriverLocationPoint[] = [];
  let currentLastTimestamp = lastKnownTimestamp ?? 0;

  for (const point of points) {
    if (isValidLocationPoint(point, currentLastTimestamp, now)) {
      validPoints.push(point);
      currentLastTimestamp = point.timestamp;
    }
  }

  return validPoints;
}

/**
 * Read the current queue from persistent MMKV storage.
 */
export function getQueuedLocationPoints(): DriverLocationPoint[] {
  try {
    const raw = queueStorage.getString(QUEUE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

/**
 * Persist the queue back to MMKV storage.
 */
function saveQueuedLocationPoints(points: DriverLocationPoint[]): void {
  try {
    queueStorage.set(QUEUE_STORAGE_KEY, JSON.stringify(points));
  } catch (error) {
    console.warn("[DriverLocationQueue] Failed to persist points to MMKV:", error);
  }
}

/**
 * Enqueue points into the circular FIFO buffer.
 * Automatically discards points older than 30 mins and limits total count to MAX_QUEUE_SIZE.
 */
export function enqueueLocationPoints(
  incomingPoints: DriverLocationPoint[],
  now: number = Date.now()
): DriverLocationPoint[] {
  if (incomingPoints.length === 0) {
    return getQueuedLocationPoints();
  }

  const existing = getQueuedLocationPoints();
  const maxAge = DRIVER_LOCATION_CONFIG.MAX_POINT_AGE_MS;
  const maxSize = DRIVER_LOCATION_CONFIG.MAX_QUEUE_SIZE;

  // Combine and prune stale points
  const combined = [...existing, ...incomingPoints].filter(
    (pt) => now - pt.timestamp <= maxAge
  );

  // Circular buffer FIFO enforcement: keep the latest MAX_QUEUE_SIZE points
  const finalQueue =
    combined.length > maxSize
      ? combined.slice(combined.length - maxSize)
      : combined;

  saveQueuedLocationPoints(finalQueue);
  return finalQueue;
}

/**
 * Pop up to `count` points from the head of the queue.
 */
export function popQueuedLocationPoints(count: number = 20): DriverLocationPoint[] {
  const current = getQueuedLocationPoints();
  if (current.length === 0) return [];

  const toSend = current.slice(0, count);
  const remaining = current.slice(count);
  saveQueuedLocationPoints(remaining);
  return toSend;
}

/**
 * Remove specific points from the queue after successful upload.
 */
export function removeQueuedPointsByTimestamps(timestamps: number[]): void {
  if (timestamps.length === 0) return;
  const timestampSet = new Set(timestamps);
  const current = getQueuedLocationPoints();
  const filtered = current.filter((pt) => !timestampSet.has(pt.timestamp));
  saveQueuedLocationPoints(filtered);
}

/**
 * Clear the offline buffer entirely (e.g. on logout or when going offline).
 */
export function clearLocationQueue(): void {
  try {
    queueStorage.remove(QUEUE_STORAGE_KEY);
    queueStorage.remove(BACKOFF_STORAGE_KEY);
  } catch {
    // Ignore storage clear errors
  }
}

/**
 * Get the current number of points in the offline buffer.
 */
export function getQueueSize(): number {
  return getQueuedLocationPoints().length;
}

// ==================== EXPONENTIAL BACKOFF LOGIC ====================

function getBackoffState(): BackoffState {
  try {
    const raw = queueStorage.getString(BACKOFF_STORAGE_KEY);
    if (!raw) return { failureCount: 0, nextAttemptTime: 0 };
    return JSON.parse(raw);
  } catch {
    return { failureCount: 0, nextAttemptTime: 0 };
  }
}

function saveBackoffState(state: BackoffState): void {
  try {
    queueStorage.set(BACKOFF_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage error
  }
}

/**
 * Check if the backoff cooldown has passed and we can attempt flushing to network.
 */
export function canAttemptFlush(now: number = Date.now()): boolean {
  const state = getBackoffState();
  return now >= state.nextAttemptTime;
}

/**
 * Reset backoff state upon successful upload.
 */
export function recordFlushSuccess(): void {
  saveBackoffState({ failureCount: 0, nextAttemptTime: 0 });
}

/**
 * Calculate next backoff interval upon failure (exponential between 2s and 60s).
 */
export function recordFlushFailure(now: number = Date.now()): void {
  const state = getBackoffState();
  const nextCount = state.failureCount + 1;
  // Exponential backoff: 2s, 4s, 8s, 16s, 32s, capped at 60s
  const delaySec = Math.min(Math.pow(2, nextCount), 60);
  const nextAttemptTime = now + delaySec * 1000;

  saveBackoffState({
    failureCount: nextCount,
    nextAttemptTime,
  });
}
