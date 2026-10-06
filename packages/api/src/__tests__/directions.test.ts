import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  getRoute,
  getMockRoute,
  calculateDistanceMeters,
  toLngLatTuple,
  type LatLngCoordinate,
} from "../directions";

describe("Mapbox Directions Service (@repo/api/directions)", () => {
  describe("toLngLatTuple", () => {
    it("should accept tuple [lng, lat]", () => {
      const tuple: [number, number] = [106.7009, 10.7769];
      const res = toLngLatTuple(tuple);
      assert.deepStrictEqual(res, [106.7009, 10.7769]);
    });

    it("should convert { latitude, longitude } object to [lng, lat] tuple", () => {
      const obj: LatLngCoordinate = { latitude: 10.7769, longitude: 106.7009 };
      const res = toLngLatTuple(obj);
      assert.deepStrictEqual(res, [106.7009, 10.7769]);
    });
  });

  describe("calculateDistanceMeters (Haversine formula)", () => {
    it("should return 0 meters for identical coordinates", () => {
      const coord: [number, number] = [106.7009, 10.7769];
      const dist = calculateDistanceMeters(coord, coord);
      assert.strictEqual(dist, 0);
    });

    it("should accurately compute distance between District 1 and Binh Thanh (~3.2 km)", () => {
      const d1: [number, number] = [106.6992, 10.7785]; // Pasteur Q1
      const bt: [number, number] = [106.7218, 10.7925]; // Vinhomes Central Park
      const dist = calculateDistanceMeters(d1, bt);
      assert.ok(dist > 2800 && dist < 3800, `Expected ~3.2km, got ${dist}m`);
    });
  });

  describe("getMockRoute", () => {
    it("should generate a realistic route result with intermediate waypoints", () => {
      const origin: [number, number] = [106.6992, 10.7785];
      const destination: [number, number] = [106.7218, 10.7925];

      const route = getMockRoute(origin, destination);

      assert.strictEqual(route.profile, "mapbox/driving");
      assert.ok(route.coordinates.length >= 6, "Expected at least 6 polyline steps");
      assert.deepStrictEqual(route.coordinates[0], origin);
      assert.deepStrictEqual(route.coordinates[route.coordinates.length - 1], destination);
      assert.ok(route.distanceMeters > 0);
      assert.ok(route.durationSeconds > 0);
    });
  });

  describe("getRoute with Fallback and Mock Mode", () => {
    it("should return mock route when no token is provided", async () => {
      const origin: [number, number] = [106.6992, 10.7785];
      const destination: [number, number] = [106.7218, 10.7925];

      const route = await getRoute(origin, destination, { accessToken: "" });

      assert.ok(route.coordinates.length > 0);
      assert.strictEqual(route.profile, "mapbox/driving");
    });

    it("should return mock route when demo placeholder token is used", async () => {
      const origin: [number, number] = [106.6992, 10.7785];
      const destination: [number, number] = [106.7218, 10.7925];

      const route = await getRoute(origin, destination, {
        accessToken: "pk.demo_token_for_testing",
      });

      assert.ok(route.coordinates.length >= 2);
      assert.ok(route.distanceMeters > 0);
    });

    it("should respect AbortSignal if cancelled before request completes", async () => {
      const controller = new AbortController();
      controller.abort();

      const origin: [number, number] = [106.6992, 10.7785];
      const destination: [number, number] = [106.7218, 10.7925];

      // With an already-aborted signal, it should throw or abort cleanly
      await assert.rejects(
        async () => {
          await getRoute(origin, destination, {
            accessToken: "pk.real_token_simulated_for_abort_test",
            signal: controller.signal,
          });
        },
        (err: Error) => {
          return (
            err.name === "AbortError" ||
            err.name === "CanceledError" ||
            err.message.includes("aborted") ||
            err.message.includes("canceled")
          );
        }
      );
    });
  });
});
