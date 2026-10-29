import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { DRIVER_LOCATION_CONFIG } from "@repo/config";
import type { DriverLocationPoint } from "@repo/api";
import {
  isValidLocationPoint,
  filterLocationBatch,
  enqueueLocationPoints,
  getQueuedLocationPoints,
  popQueuedLocationPoints,
  clearLocationQueue,
  getQueueSize,
  canAttemptFlush,
  recordFlushSuccess,
  recordFlushFailure,
} from "../background/driverLocationQueue";

describe("Driver Location - Point Validation & Accuracy Filter", () => {
  const now = 1700000000000;

  it("should accept valid GPS point in Ho Chi Minh City", () => {
    const point: DriverLocationPoint = {
      latitude: 10.7769,
      longitude: 106.7009,
      accuracy: 15,
      timestamp: now - 5000,
    };

    assert.strictEqual(isValidLocationPoint(point, 0, now), true);
  });

  it("should reject points with accuracy worse than threshold (e.g. > 65m)", () => {
    const badAccuracyPoint: DriverLocationPoint = {
      latitude: 10.7769,
      longitude: 106.7009,
      accuracy: 85, // > 65m
      timestamp: now - 5000,
    };

    assert.strictEqual(isValidLocationPoint(badAccuracyPoint, 0, now), false);
  });

  it("should reject (0, 0) Null Island and out-of-bound coordinates", () => {
    const nullIsland: DriverLocationPoint = {
      latitude: 0,
      longitude: 0,
      accuracy: 10,
      timestamp: now - 1000,
    };
    assert.strictEqual(isValidLocationPoint(nullIsland, 0, now), false);

    const outOfBounds: DriverLocationPoint = {
      latitude: 95.0, // > 90
      longitude: 106.7,
      accuracy: 10,
      timestamp: now - 1000,
    };
    assert.strictEqual(isValidLocationPoint(outOfBounds, 0, now), false);
  });

  it("should reject stale points older than MAX_POINT_AGE_MS (30 minutes)", () => {
    const stalePoint: DriverLocationPoint = {
      latitude: 10.7769,
      longitude: 106.7009,
      accuracy: 10,
      timestamp: now - (35 * 60 * 1000), // 35 minutes ago
    };

    assert.strictEqual(isValidLocationPoint(stalePoint, 0, now), false);
  });

  it("should reject points with duplicate or backwards timestamps", () => {
    const lastTimestamp = now - 2000;
    const duplicatePoint: DriverLocationPoint = {
      latitude: 10.7769,
      longitude: 106.7009,
      accuracy: 10,
      timestamp: lastTimestamp,
    };

    assert.strictEqual(isValidLocationPoint(duplicatePoint, lastTimestamp, now), false);
  });

  it("should filter batch and keep only valid ascending points", () => {
    const rawBatch: DriverLocationPoint[] = [
      { latitude: 10.7761, longitude: 106.7001, accuracy: 12, timestamp: now - 15000 },
      { latitude: 10.7762, longitude: 106.7002, accuracy: 120, timestamp: now - 12000 }, // bad accuracy
      { latitude: 10.7763, longitude: 106.7003, accuracy: 15, timestamp: now - 10000 },
      { latitude: 10.7764, longitude: 106.7004, accuracy: 10, timestamp: now - 10000 }, // duplicate timestamp
      { latitude: 10.7765, longitude: 106.7005, accuracy: 14, timestamp: now - 5000 },
    ];

    const filtered = filterLocationBatch(rawBatch, 0, now);
    assert.strictEqual(filtered.length, 3);
    assert.strictEqual(filtered[0]?.latitude, 10.7761);
    assert.strictEqual(filtered[1]?.latitude, 10.7763);
    assert.strictEqual(filtered[2]?.latitude, 10.7765);
  });
});

describe("Driver Location - Circular FIFO Buffer & Offline Queue", () => {
  const baseTime = 1700000000000;

  beforeEach(() => {
    clearLocationQueue();
  });

  it("should enqueue and retrieve location points", () => {
    const pts: DriverLocationPoint[] = [
      { latitude: 10.78, longitude: 106.70, accuracy: 10, timestamp: baseTime },
      { latitude: 10.79, longitude: 106.71, accuracy: 10, timestamp: baseTime + 5000 },
    ];

    enqueueLocationPoints(pts, baseTime + 10000);
    assert.strictEqual(getQueueSize(), 2);

    const queued = getQueuedLocationPoints();
    assert.strictEqual(queued.length, 2);
    assert.strictEqual(queued[0]?.latitude, 10.78);
  });

  it("should cap queue to MAX_QUEUE_SIZE (50) and discard oldest points", () => {
    const max = DRIVER_LOCATION_CONFIG.MAX_QUEUE_SIZE; // 50
    const points: DriverLocationPoint[] = [];

    // Create 60 sequential points
    for (let i = 0; i < 60; i++) {
      points.push({
        latitude: 10.70 + i * 0.001,
        longitude: 106.70 + i * 0.001,
        accuracy: 10,
        timestamp: baseTime + i * 1000,
      });
    }

    enqueueLocationPoints(points, baseTime + 70000);

    const queue = getQueuedLocationPoints();
    assert.strictEqual(queue.length, max);
    // Oldest 10 points (indices 0..9) should have been pruned
    assert.strictEqual(queue[0]?.latitude, 10.70 + 10 * 0.001);
    assert.strictEqual(queue[max - 1]?.latitude, 10.70 + 59 * 0.001);
  });

  it("should pop points from queue head", () => {
    const pts: DriverLocationPoint[] = [
      { latitude: 10.1, longitude: 106.1, accuracy: 10, timestamp: baseTime + 1000 },
      { latitude: 10.2, longitude: 106.2, accuracy: 10, timestamp: baseTime + 2000 },
      { latitude: 10.3, longitude: 106.3, accuracy: 10, timestamp: baseTime + 3000 },
    ];

    enqueueLocationPoints(pts, baseTime + 5000);
    const popped = popQueuedLocationPoints(2);

    assert.strictEqual(popped.length, 2);
    assert.strictEqual(popped[0]?.latitude, 10.1);
    assert.strictEqual(popped[1]?.latitude, 10.2);

    const remaining = getQueuedLocationPoints();
    assert.strictEqual(remaining.length, 1);
    assert.strictEqual(remaining[0]?.latitude, 10.3);
  });
});

describe("Driver Location - Exponential Backoff & Network Recovery", () => {
  const baseTime = 1700000000000;

  beforeEach(() => {
    clearLocationQueue();
  });

  it("should allow flush initially", () => {
    assert.strictEqual(canAttemptFlush(baseTime), true);
  });

  it("should throttle flush attempts after failure using backoff cooldown", () => {
    recordFlushFailure(baseTime); // 1st failure => 2s delay

    // Immediate retry should be blocked
    assert.strictEqual(canAttemptFlush(baseTime + 1000), false);

    // After 2 seconds, retry should be allowed
    assert.strictEqual(canAttemptFlush(baseTime + 2100), true);
  });

  it("should reset backoff on successful flush", () => {
    recordFlushFailure(baseTime);
    assert.strictEqual(canAttemptFlush(baseTime + 500), false);

    recordFlushSuccess();
    assert.strictEqual(canAttemptFlush(baseTime + 500), true);
  });
});

describe("Driver Location - Service Modes & Configurations", () => {
  it("should define balanced accuracy and longer intervals for online_idle", () => {
    const idle = DRIVER_LOCATION_CONFIG.MODES.online_idle;
    assert.strictEqual(idle.accuracy, 3); // LocationAccuracy.Balanced
    assert.strictEqual(idle.timeInterval, 15000); // 15 seconds
    assert.strictEqual(idle.distanceInterval, 25); // 25 meters
    assert.ok(idle.notificationTitle.includes("sẵn sàng"));
  });

  it("should define high accuracy and frequent intervals for on_delivery", () => {
    const delivery = DRIVER_LOCATION_CONFIG.MODES.on_delivery;
    assert.strictEqual(delivery.accuracy, 4); // LocationAccuracy.High
    assert.strictEqual(delivery.timeInterval, 5000); // 5 seconds
    assert.strictEqual(delivery.distanceInterval, 10); // 10 meters
    assert.ok(delivery.notificationTitle.includes("giao đơn"));
  });
});

describe("Driver Location - Store State & Background Auth Failure Handling", () => {
  it("should record background auth failure flag and transition online to offline", async () => {
    const { useDriverStore } = await import("@repo/store");

    useDriverStore.getState().setIsOnline(true);
    assert.strictEqual(useDriverStore.getState().isOnline, true);

    // Simulate headless background task experiencing 401 refresh failure
    useDriverStore.getState().setAuthFailedInBackground(true);
    useDriverStore.getState().setIsOnline(false);

    assert.strictEqual(useDriverStore.getState().authFailedInBackground, true);
    assert.strictEqual(useDriverStore.getState().isOnline, false);

    // Clear flag when driver acknowledges the alert
    useDriverStore.getState().clearAuthFailedInBackground();
    assert.strictEqual(useDriverStore.getState().authFailedInBackground, false);
  });
});

