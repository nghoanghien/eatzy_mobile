import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import Module from "node:module";

// ======== Mock Infrastructure ========

interface MockLocationState {
  providerStatus: { locationServicesEnabled: boolean };
  foregroundPermission: { status: string; canAskAgain: boolean; granted: boolean };
  requestPermissionResult: { status: string; canAskAgain: boolean; granted: boolean };
  lastKnownPosition: { coords: { latitude: number; longitude: number } } | null;
  currentPosition: { coords: { latitude: number; longitude: number } } | null;
  currentPositionDelayMs: number;
  shouldCurrentPositionThrow: boolean;
  geocodedAddresses: Array<{
    name?: string | null;
    street?: string | null;
    streetNumber?: string | null;
    district?: string | null;
    subregion?: string | null;
    city?: string | null;
    region?: string | null;
    formattedAddress?: string | null;
  }>;
  getCurrentPositionCallCount: number;
  requestPermissionCallCount: number;
}

const mockLocationState: MockLocationState = {
  providerStatus: { locationServicesEnabled: true },
  foregroundPermission: { status: "granted", canAskAgain: true, granted: true },
  requestPermissionResult: { status: "granted", canAskAgain: true, granted: true },
  lastKnownPosition: null,
  currentPosition: { coords: { latitude: 10.7769, longitude: 106.7009 } },
  currentPositionDelayMs: 0,
  shouldCurrentPositionThrow: false,
  geocodedAddresses: [
    {
      streetNumber: "123",
      street: "Nguyễn Huệ",
      district: "Quận 1",
      city: "Hồ Chí Minh",
    },
  ],
  getCurrentPositionCallCount: 0,
  requestPermissionCallCount: 0,
};

let settingsOpened = false;

// Intercept react-native and expo-location
// @ts-expect-error Node module internals patching for mock
const origLoad = Module._load;
// @ts-expect-error Node module internals patching for mock
Module._load = function (request: string, parent: unknown, isMain: boolean) {
  if (request === "react-native") {
    return {
      Linking: {
        openSettings: async () => {
          settingsOpened = true;
        },
      },
    };
  }
  if (request === "expo-location") {
    return {
      Accuracy: {
        Lowest: 1,
        Low: 2,
        Balanced: 3,
        High: 4,
        Highest: 5,
        BestForNavigation: 6,
      },
      PermissionStatus: {
        UNDETERMINED: "undetermined",
        GRANTED: "granted",
        DENIED: "denied",
      },
      getProviderStatusAsync: async () => mockLocationState.providerStatus,
      getForegroundPermissionsAsync: async () => mockLocationState.foregroundPermission,
      requestForegroundPermissionsAsync: async () => {
        mockLocationState.requestPermissionCallCount++;
        return mockLocationState.requestPermissionResult;
      },
      getLastKnownPositionAsync: async () => mockLocationState.lastKnownPosition,
      getCurrentPositionAsync: async () => {
        mockLocationState.getCurrentPositionCallCount++;
        if (mockLocationState.currentPositionDelayMs > 0) {
          await new Promise((resolve) =>
            setTimeout(resolve, mockLocationState.currentPositionDelayMs)
          );
        }
        if (mockLocationState.shouldCurrentPositionThrow) {
          throw new Error("GPS Signal Timeout or Location unavailable");
        }
        if (!mockLocationState.currentPosition) {
          throw new Error("No position found");
        }
        return mockLocationState.currentPosition;
      },
      reverseGeocodeAsync: async () => mockLocationState.geocodedAddresses,
    };
  }
  return origLoad.call(this, request, parent, isMain);
};

// Import module after mock interceptor is configured
// eslint-disable-next-line @typescript-eslint/no-var-requires
const {
  requestLocationResolution,
  openLocationSettings,
  _resetLocationModuleState,
  DEFAULT_LOCATION_HCMC,
  DEFAULT_LOCATION_HANOI,
} = require("../useUserLocation");

describe("useUserLocation Location Resolution Engine", () => {
  beforeEach(() => {
    _resetLocationModuleState();
    delete process.env.EXPO_PUBLIC_DEV_LOCATION_LAT;
    delete process.env.EXPO_PUBLIC_DEV_LOCATION_LNG;
    delete process.env.EXPO_PUBLIC_DEV_LOCATION_ADDRESS;
    delete process.env.EXPO_PUBLIC_DEV_LOCATION_CITY;
    settingsOpened = false;

    // Reset default mock state to healthy GPS
    mockLocationState.providerStatus = { locationServicesEnabled: true };
    mockLocationState.foregroundPermission = {
      status: "granted",
      canAskAgain: true,
      granted: true,
    };
    mockLocationState.requestPermissionResult = {
      status: "granted",
      canAskAgain: true,
      granted: true,
    };
    mockLocationState.lastKnownPosition = null;
    mockLocationState.currentPosition = { coords: { latitude: 10.7769, longitude: 106.7009 } };
    mockLocationState.currentPositionDelayMs = 0;
    mockLocationState.shouldCurrentPositionThrow = false;
    mockLocationState.geocodedAddresses = [
      {
        streetNumber: "123",
        street: "Nguyễn Huệ",
        district: "Quận 1",
        city: "Hồ Chí Minh",
      },
    ];
    mockLocationState.getCurrentPositionCallCount = 0;
    mockLocationState.requestPermissionCallCount = 0;
  });

  describe("Case 1: Permission Granted & Valid GPS", () => {
    it("should resolve real coordinates and reverse geocoded address with isFallback: false", async () => {
      mockLocationState.currentPosition = {
        coords: { latitude: 16.0544, longitude: 108.2022 }, // Da Nang
      };
      mockLocationState.geocodedAddresses = [
        {
          streetNumber: "50",
          street: "Bạch Đằng",
          district: "Hải Châu",
          city: "Đà Nẵng",
        },
      ];

      const res = await requestLocationResolution({ force: true });

      assert.strictEqual(res.status, "granted");
      assert.strictEqual(res.isFallback, false);
      assert.strictEqual(res.error, null);
      assert.strictEqual(res.location.latitude, 16.0544);
      assert.strictEqual(res.location.longitude, 108.2022);
      assert.strictEqual(res.location.address, "50 Bạch Đằng, Hải Châu, Đà Nẵng");
      assert.strictEqual(res.location.city, "Đà Nẵng");
    });
  });

  describe("Case 2: Location Services Disabled on Device", () => {
    it("should return status 'services_disabled' and fallback without requesting permissions", async () => {
      mockLocationState.providerStatus = { locationServicesEnabled: false };

      const res = await requestLocationResolution({ force: true });

      assert.strictEqual(res.status, "services_disabled");
      assert.strictEqual(res.isFallback, true);
      assert.ok(res.error?.includes("Location is turned off"));
      assert.strictEqual(res.location.latitude, DEFAULT_LOCATION_HCMC.latitude);
      assert.strictEqual(res.location.longitude, DEFAULT_LOCATION_HCMC.longitude);
      // Ensure system permission dialog was not invoked
      assert.strictEqual(mockLocationState.requestPermissionCallCount, 0);
    });
  });

  describe("Case 3: Permission Denied (Can Ask Again)", () => {
    it("should request permission, receive denied, and return status 'denied' with fallback", async () => {
      mockLocationState.foregroundPermission = {
        status: "denied",
        canAskAgain: true,
        granted: false,
      };
      mockLocationState.requestPermissionResult = {
        status: "denied",
        canAskAgain: true,
        granted: false,
      };

      const res = await requestLocationResolution({ force: true });

      assert.strictEqual(mockLocationState.requestPermissionCallCount, 1);
      assert.strictEqual(res.status, "denied");
      assert.strictEqual(res.isFallback, true);
      assert.strictEqual(res.location.latitude, DEFAULT_LOCATION_HCMC.latitude);
    });
  });

  describe("Case 4: Permission Blocked (canAskAgain: false)", () => {
    it("should return status 'blocked' immediately if canAskAgain is false, and support openLocationSettings", async () => {
      mockLocationState.foregroundPermission = {
        status: "denied",
        canAskAgain: false,
        granted: false,
      };

      const res = await requestLocationResolution({ force: true });

      assert.strictEqual(res.status, "blocked");
      assert.strictEqual(res.isFallback, true);
      assert.strictEqual(mockLocationState.requestPermissionCallCount, 0);

      // Verify openLocationSettings works
      await openLocationSettings();
      assert.strictEqual(settingsOpened, true, "openLocationSettings must trigger Linking.openSettings");
    });

    it("should transition to 'blocked' if user permanently denies during request dialog", async () => {
      mockLocationState.foregroundPermission = {
        status: "undetermined",
        canAskAgain: true,
        granted: false,
      };
      mockLocationState.requestPermissionResult = {
        status: "denied",
        canAskAgain: false,
        granted: false,
      };

      const res = await requestLocationResolution({ force: true });

      assert.strictEqual(res.status, "blocked");
      assert.strictEqual(res.isFallback, true);
    });
  });

  describe("Case 5: GPS Error / Timeout", () => {
    it("should gracefully catch GPS error, avoid crashes, and return status 'error' with fallback", async () => {
      mockLocationState.shouldCurrentPositionThrow = true;

      const res = await requestLocationResolution({ force: true, timeout: 500 });

      assert.strictEqual(res.status, "error");
      assert.strictEqual(res.isFallback, true);
      assert.ok(res.error?.includes("GPS Signal Timeout") || res.error?.includes("could not be found"));
      assert.strictEqual(res.location.latitude, DEFAULT_LOCATION_HCMC.latitude);
    });

    it("should support custom defaultLocation fallback (e.g. Hanoi)", async () => {
      mockLocationState.shouldCurrentPositionThrow = true;

      const res = await requestLocationResolution({
        force: true,
        defaultLocation: DEFAULT_LOCATION_HANOI,
      });

      assert.strictEqual(res.status, "error");
      assert.strictEqual(res.isFallback, true);
      assert.strictEqual(res.location.latitude, DEFAULT_LOCATION_HANOI.latitude);
      assert.strictEqual(res.location.longitude, DEFAULT_LOCATION_HANOI.longitude);
      assert.strictEqual(res.location.city, "Hà Nội");
    });
  });

  describe("Case 6: Concurrent Request Deduplication (Chống Gọi Trùng)", () => {
    it("should merge concurrent calls into a single in-flight promise and only execute GPS fix once", async () => {
      mockLocationState.currentPositionDelayMs = 50; // Simulate network/GPS latency

      // Simulate 5 simultaneous component mounts invoking requestLocationResolution
      const calls = [
        requestLocationResolution(),
        requestLocationResolution(),
        requestLocationResolution(),
        requestLocationResolution(),
        requestLocationResolution(),
      ];

      const results = await Promise.all(calls);

      // Verify all 5 callers received identical resolution
      for (const res of results) {
        assert.strictEqual(res.status, "granted");
        assert.strictEqual(res.isFallback, false);
        assert.strictEqual(res.location.latitude, 10.7769);
      }

      // GPS hardware must only be queried ONCE
      assert.strictEqual(
        mockLocationState.getCurrentPositionCallCount,
        1,
        "Deduplication must ensure only 1 GPS getCurrentPosition call is made for concurrent requests"
      );
    });
  });

  describe("Case 7: Developer Mock Coordinates Override", () => {
    it("should return dev mock coordinates when __DEV__ is true and EXPO_PUBLIC_DEV_LOCATION_LAT/LNG are provided", async () => {
      (globalThis as unknown as { __DEV__: boolean }).__DEV__ = true;
      process.env.EXPO_PUBLIC_DEV_LOCATION_LAT = "10.123456";
      process.env.EXPO_PUBLIC_DEV_LOCATION_LNG = "106.987654";
      process.env.EXPO_PUBLIC_DEV_LOCATION_ADDRESS = "Tòa nhà Bitexco Dev";
      process.env.EXPO_PUBLIC_DEV_LOCATION_CITY = "Dev City";

      const res = await requestLocationResolution({ force: true });

      assert.strictEqual(res.status, "granted");
      assert.strictEqual(res.isFallback, false);
      assert.strictEqual(res.location.latitude, 10.123456);
      assert.strictEqual(res.location.longitude, 106.987654);
      assert.strictEqual(res.location.address, "Tòa nhà Bitexco Dev");
      assert.strictEqual(res.location.city, "Dev City");
      // Hardware GPS should not be called when dev mock is provided
      assert.strictEqual(mockLocationState.getCurrentPositionCallCount, 0);
    });

    it("should strictly ignore mock coordinates when in production (__DEV__ === false)", async () => {
      (globalThis as unknown as { __DEV__: boolean }).__DEV__ = false;
      process.env.EXPO_PUBLIC_DEV_LOCATION_LAT = "10.123456";
      process.env.EXPO_PUBLIC_DEV_LOCATION_LNG = "106.987654";

      const res = await requestLocationResolution({ force: true });

      // In production, real GPS must be resolved instead of mock coordinates
      assert.strictEqual(res.status, "granted");
      assert.strictEqual(res.location.latitude, 10.7769);
      assert.strictEqual(res.location.longitude, 106.7009);
      assert.strictEqual(mockLocationState.getCurrentPositionCallCount, 1);
    });
  });
});
