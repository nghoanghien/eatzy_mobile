import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  calculateBearing,
  interpolatePosition,
  calculateCameraBounds,
  formatDistance,
  formatDuration,
  isMapboxToken,
  type LngLat,
} from "../utils/mapUtils";

describe("Map Mathematical Utilities & Pure Helpers (@repo/ui/map/mapUtils)", () => {
  describe("calculateBearing (Trigonometric vehicle heading azimuth)", () => {
    it("should calculate due North as 0 degrees", () => {
      const start: LngLat = [106.7, 10.7];
      const end: LngLat = [106.7, 10.8];
      const bearing = calculateBearing(start, end);
      assert.ok(Math.abs(bearing - 0) < 0.1 || Math.abs(bearing - 360) < 0.1);
    });

    it("should calculate due East as ~90 degrees", () => {
      const start: LngLat = [106.7, 10.7];
      const end: LngLat = [106.8, 10.7];
      const bearing = calculateBearing(start, end);
      assert.ok(Math.abs(bearing - 90) < 1.0, `Expected ~90 deg, got ${bearing}`);
    });

    it("should calculate due South as ~180 degrees", () => {
      const start: LngLat = [106.7, 10.8];
      const end: LngLat = [106.7, 10.7];
      const bearing = calculateBearing(start, end);
      assert.ok(Math.abs(bearing - 180) < 1.0, `Expected ~180 deg, got ${bearing}`);
    });

    it("should calculate due West as ~270 degrees", () => {
      const start: LngLat = [106.8, 10.7];
      const end: LngLat = [106.7, 10.7];
      const bearing = calculateBearing(start, end);
      assert.ok(Math.abs(bearing - 270) < 1.0, `Expected ~270 deg, got ${bearing}`);
    });
  });

  describe("interpolatePosition (Smooth driver position interpolation)", () => {
    const start: LngLat = [106.7, 10.7];
    const end: LngLat = [106.8, 10.9];

    it("should return start coordinate at fraction 0", () => {
      const pos = interpolatePosition(start, end, 0);
      assert.deepStrictEqual(pos, start);
    });

    it("should return end coordinate at fraction 1", () => {
      const pos = interpolatePosition(start, end, 1);
      assert.deepStrictEqual(pos, end);
    });

    it("should return exact midpoint at fraction 0.5", () => {
      const pos = interpolatePosition(start, end, 0.5);
      assert.deepStrictEqual(pos, [106.75, 10.8]);
    });

    it("should clamp fractions below 0 and above 1", () => {
      const posUnder = interpolatePosition(start, end, -0.5);
      assert.deepStrictEqual(posUnder, start);

      const posOver = interpolatePosition(start, end, 1.5);
      assert.deepStrictEqual(posOver, end);
    });
  });

  describe("calculateCameraBounds (Bounding box with safe UI padding)", () => {
    it("should return null when points list is empty", () => {
      const bounds = calculateCameraBounds([]);
      assert.strictEqual(bounds, null);
    });

    it("should expand a single point by delta 0.005 to prevent camera collapse", () => {
      const singlePoint: LngLat = [106.7, 10.7];
      const bounds = calculateCameraBounds([singlePoint]);

      assert.ok(bounds !== null);
      assert.strictEqual(bounds.ne[0], 106.705);
      assert.strictEqual(bounds.ne[1], 10.705);
      assert.strictEqual(bounds.sw[0], 106.695);
      assert.strictEqual(bounds.sw[1], 10.695);
    });

    it("should envelope multiple points and apply bottom/top padding", () => {
      const points: LngLat[] = [
        [106.68, 10.75],
        [106.72, 10.8],
        [106.7, 10.78],
      ];
      const padding = { top: 80, bottom: 150, left: 50, right: 50 };
      const bounds = calculateCameraBounds(points, padding);

      assert.ok(bounds !== null);
      assert.strictEqual(bounds.ne[0], 106.72);
      assert.strictEqual(bounds.ne[1], 10.8);
      assert.strictEqual(bounds.sw[0], 106.68);
      assert.strictEqual(bounds.sw[1], 10.75);
      assert.strictEqual(bounds.paddingBottom, 150);
      assert.strictEqual(bounds.paddingTop, 80);
    });
  });

  describe("isMapboxToken", () => {
    it("accepts a public token and rejects placeholders", () => {
      assert.strictEqual(isMapboxToken(`pk.${"a1_-".repeat(12)}.${"b2".repeat(11)}`), true);
      for (const token of ["", "pk.your_mapbox_public_token_here", "YOUR_TOKEN", `sk.${"a".repeat(40)}.${"b".repeat(22)}`]) {
        assert.strictEqual(isMapboxToken(token), false, token);
      }
    });
  });

  describe("formatDistance & formatDuration", () => {
    it("should format meters into Vietnamese text", () => {
      assert.strictEqual(formatDistance(450), "450 m");
      assert.strictEqual(formatDistance(1250), "1.3 km");
      assert.strictEqual(formatDistance(3800), "3.8 km");
    });

    it("should format seconds into Vietnamese duration", () => {
      assert.strictEqual(formatDuration(40), "1 phút");
      assert.strictEqual(formatDuration(720), "12 phút");
      assert.strictEqual(formatDuration(3660), "1h 1p");
      assert.strictEqual(formatDuration(5400), "1h 30p");
    });
  });
});
