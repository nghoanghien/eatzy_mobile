import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { roundCoord, isDeviatedFromRoute } from "../useDirectionsRoute";

describe("Route Cache Helpers & Thresholds (@repo/hooks/useDirectionsRoute)", () => {
  describe("roundCoord (Coordinate rounding to prevent GPS jitter re-queries)", () => {
    it("should round coordinate to 4 decimal places (~11m resolution)", () => {
      assert.strictEqual(roundCoord(10.7768912), 10.7769);
      assert.strictEqual(roundCoord(106.700949), 106.7009);
    });

    it("should return identical values for minor GPS sub-meter fluctuations", () => {
      const reading1 = 10.776882;
      const reading2 = 10.776915;
      assert.strictEqual(roundCoord(reading1), roundCoord(reading2));
    });
  });

  describe("isDeviatedFromRoute (Corridor deviation checking threshold)", () => {
    const route: [number, number][] = [
      [106.699, 10.778],
      [106.705, 10.782],
      [106.712, 10.788],
      [106.721, 10.792],
    ];

    it("should return false when position is right on the route waypoint", () => {
      const onRoutePos: [number, number] = [106.705, 10.782];
      const isDeviated = isDeviatedFromRoute(onRoutePos, route, 50);
      assert.strictEqual(isDeviated, false);
    });

    it("should return false when driver is within the 50m corridor", () => {
      // 0.0001 deg lat is ~11 meters offset
      const nearPos: [number, number] = [106.7051, 10.7821];
      const isDeviated = isDeviatedFromRoute(nearPos, route, 50);
      assert.strictEqual(isDeviated, false);
    });

    it("should return true when driver has deviated > 50m off route corridor", () => {
      // 0.005 deg is ~550 meters away
      const farPos: [number, number] = [106.705, 10.795];
      const isDeviated = isDeviatedFromRoute(farPos, route, 50);
      assert.strictEqual(isDeviated, true);
    });

    it("should return true when route is empty or null", () => {
      assert.strictEqual(isDeviatedFromRoute([106.7, 10.7], null), true);
      assert.strictEqual(isDeviatedFromRoute([106.7, 10.7], []), true);
    });
  });
});
