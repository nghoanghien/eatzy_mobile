import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import Module from "node:module";

// ======== Mock Infrastructure ========

interface MockKeepAwakeState {
  activeTags: Set<string>;
  activateCallCount: number;
  deactivateCallCount: number;
  shouldActivateThrow: boolean;
  shouldDeactivateThrow: boolean;
  activationGate?: Promise<void>;
}

const mockKeepAwakeState: MockKeepAwakeState = {
  activeTags: new Set<string>(),
  activateCallCount: 0,
  deactivateCallCount: 0,
  shouldActivateThrow: false,
  shouldDeactivateThrow: false,
};

// Intercept expo-keep-awake in Node require pipeline
// @ts-expect-error Node module internals patching for mock
const origLoad = Module._load;
// @ts-expect-error Node module internals patching for mock
Module._load = function (request: string, parent: unknown, isMain: boolean) {
  if (request === "expo-keep-awake") {
    return {
      activateKeepAwakeAsync: async (tag: string) => {
        mockKeepAwakeState.activateCallCount++;
        await mockKeepAwakeState.activationGate;
        if (mockKeepAwakeState.shouldActivateThrow) {
          throw new Error("Native keep-awake activation failed");
        }
        mockKeepAwakeState.activeTags.add(tag);
      },
      deactivateKeepAwake: async (tag: string) => {
        mockKeepAwakeState.deactivateCallCount++;
        if (mockKeepAwakeState.shouldDeactivateThrow) {
          throw new Error("Native keep-awake deactivation failed");
        }
        mockKeepAwakeState.activeTags.delete(tag);
      },
      isAvailableAsync: async () => true,
    };
  }
  return origLoad.call(this, request, parent, isMain);
};

// Import module after mock interceptor is configured
// eslint-disable-next-line @typescript-eslint/no-var-requires
const {
  syncScreenAwakeState,
  cleanupScreenAwakeState,
  activateScreenAwake,
  deactivateScreenAwake,
  isScreenAwakeSupported,
  SCREEN_AWAKE_TAGS,
  createScreenAwakeController,
} = require("../useScreenAwake");

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { useAppSettingsStore } = require("@repo/store");

describe("useScreenAwake Screen Keep-Awake Engine", () => {
  beforeEach(() => {
    mockKeepAwakeState.activeTags.clear();
    mockKeepAwakeState.activateCallCount = 0;
    mockKeepAwakeState.deactivateCallCount = 0;
    mockKeepAwakeState.shouldActivateThrow = false;
    mockKeepAwakeState.shouldDeactivateThrow = false;
    mockKeepAwakeState.activationGate = undefined;
  });

  describe("Case 1: Bật khi enabled = true", () => {
    it("releases a delayed activation when disabled or unmounted before it finishes", async () => {
      for (const unmount of [false, true]) {
        let resolve!: () => void;
        mockKeepAwakeState.activationGate = new Promise<void>((done) => {
          resolve = done;
        });
        const controller = createScreenAwakeController();
        const activating = controller.update(true, "delayed");
        await Promise.resolve();
        const ending = unmount
          ? controller.release()
          : controller.update(false, "delayed");
        resolve();
        await Promise.all([activating, ending]);
        assert.equal(mockKeepAwakeState.activeTags.has("delayed"), false);
      }
    });

    it("keeps the newest activation when an older activation completes late", async () => {
      let resolve!: () => void;
      mockKeepAwakeState.activationGate = new Promise<void>((done) => {
        resolve = done;
      });
      const controller = createScreenAwakeController();
      const first = controller.update(true, "same-tag");
      await Promise.resolve();
      const cleanup = controller.release();
      const latest = controller.update(true, "same-tag");
      resolve();
      await Promise.all([first, cleanup, latest]);
      assert.equal(mockKeepAwakeState.activeTags.has("same-tag"), true);
      await controller.release();
      assert.equal(mockKeepAwakeState.activeTags.has("same-tag"), false);
    });
    it("should call activateKeepAwakeAsync and register tag when enabled is true", async () => {
      const state = { isActivated: false, isMounted: true };
      const tag = SCREEN_AWAKE_TAGS.DRIVER_ONLINE;

      await syncScreenAwakeState(true, tag, state);

      assert.strictEqual(state.isActivated, true);
      assert.strictEqual(mockKeepAwakeState.activeTags.has(tag), true);
      assert.strictEqual(mockKeepAwakeState.activateCallCount, 1);
    });

    it("should be idempotent and not call activateKeepAwakeAsync again if already active", async () => {
      const state = { isActivated: false, isMounted: true };
      const tag = SCREEN_AWAKE_TAGS.DRIVER_ONLINE;

      await syncScreenAwakeState(true, tag, state);
      await syncScreenAwakeState(true, tag, state);
      await syncScreenAwakeState(true, tag, state);

      assert.strictEqual(state.isActivated, true);
      assert.strictEqual(
        mockKeepAwakeState.activateCallCount,
        1,
        "Must only activate once (idempotent)",
      );
    });
  });

  describe("Case 2: Tắt khi enabled = false", () => {
    it("should call deactivateKeepAwake and remove tag when enabled becomes false", async () => {
      const state = { isActivated: false, isMounted: true };
      const tag = SCREEN_AWAKE_TAGS.DRIVER_ONLINE;

      // 1. Activate
      await syncScreenAwakeState(true, tag, state);
      assert.strictEqual(state.isActivated, true);
      assert.strictEqual(mockKeepAwakeState.activeTags.has(tag), true);

      // 2. Deactivate
      await syncScreenAwakeState(false, tag, state);
      assert.strictEqual(state.isActivated, false);
      assert.strictEqual(mockKeepAwakeState.activeTags.has(tag), false);
      assert.strictEqual(mockKeepAwakeState.deactivateCallCount, 1);
    });

    it("should not call deactivateKeepAwake if state was not currently active", async () => {
      const state = { isActivated: false, isMounted: true };
      const tag = SCREEN_AWAKE_TAGS.DRIVER_ONLINE;

      await syncScreenAwakeState(false, tag, state);

      assert.strictEqual(state.isActivated, false);
      assert.strictEqual(mockKeepAwakeState.deactivateCallCount, 0);
    });
  });

  describe("Case 3: Cleanup khi unmount", () => {
    it("should release keep-awake lock and mark isMounted = false upon unmount", async () => {
      const state = { isActivated: false, isMounted: true };
      const tag = SCREEN_AWAKE_TAGS.RESTAURANT_KDS_OPEN;

      // Mount and activate
      await syncScreenAwakeState(true, tag, state);
      assert.strictEqual(state.isActivated, true);
      assert.strictEqual(mockKeepAwakeState.activeTags.has(tag), true);

      // Unmount cleanup
      await cleanupScreenAwakeState(tag, state);

      assert.strictEqual(state.isMounted, false);
      assert.strictEqual(state.isActivated, false);
      assert.strictEqual(mockKeepAwakeState.activeTags.has(tag), false);
      assert.strictEqual(mockKeepAwakeState.deactivateCallCount, 1);
    });
  });

  describe("Case 4: Hai tag độc lập không ghi đè nhau", () => {
    it("should maintain independent active status for driver and restaurant tags", async () => {
      const driverState = { isActivated: false, isMounted: true };
      const restaurantState = { isActivated: false, isMounted: true };

      const tagDriver = SCREEN_AWAKE_TAGS.DRIVER_ONLINE;
      const tagRestaurant = SCREEN_AWAKE_TAGS.RESTAURANT_KDS_OPEN;

      // 1. Activate Driver
      await syncScreenAwakeState(true, tagDriver, driverState);
      assert.strictEqual(mockKeepAwakeState.activeTags.has(tagDriver), true);
      assert.strictEqual(mockKeepAwakeState.activeTags.size, 1);

      // 2. Activate Restaurant
      await syncScreenAwakeState(true, tagRestaurant, restaurantState);
      assert.strictEqual(
        mockKeepAwakeState.activeTags.has(tagRestaurant),
        true,
      );
      assert.strictEqual(mockKeepAwakeState.activeTags.size, 2);

      // 3. Deactivate Driver: Restaurant must STILL be active!
      await syncScreenAwakeState(false, tagDriver, driverState);
      assert.strictEqual(mockKeepAwakeState.activeTags.has(tagDriver), false);
      assert.strictEqual(
        mockKeepAwakeState.activeTags.has(tagRestaurant),
        true,
      );
      assert.strictEqual(mockKeepAwakeState.activeTags.size, 1);

      // 4. Deactivate Restaurant
      await syncScreenAwakeState(false, tagRestaurant, restaurantState);
      assert.strictEqual(
        mockKeepAwakeState.activeTags.has(tagRestaurant),
        false,
      );
      assert.strictEqual(mockKeepAwakeState.activeTags.size, 0);
    });
  });

  describe("Case 5: Xử lý lỗi an toàn không crash app", () => {
    it("should catch native activation error safely without crashing", async () => {
      mockKeepAwakeState.shouldActivateThrow = true;
      const state = { isActivated: false, isMounted: true };

      // Should not throw
      await syncScreenAwakeState(true, "failing-tag", state);

      assert.strictEqual(state.isActivated, false);
      assert.strictEqual(
        mockKeepAwakeState.activeTags.has("failing-tag"),
        false,
      );
    });

    it("should catch native deactivation error safely without crashing", async () => {
      const state = { isActivated: true, isMounted: true };
      mockKeepAwakeState.activeTags.add("failing-tag");
      mockKeepAwakeState.shouldDeactivateThrow = true;

      // Should not throw
      await cleanupScreenAwakeState("failing-tag", state);

      assert.strictEqual(state.isActivated, false);
    });

    it("activateScreenAwake and deactivateScreenAwake programmatic helpers return boolean", async () => {
      mockKeepAwakeState.shouldActivateThrow = false;
      const success = await activateScreenAwake("test-tag");
      assert.strictEqual(success, true);

      mockKeepAwakeState.shouldActivateThrow = true;
      const failure = await activateScreenAwake("test-tag-fail");
      assert.strictEqual(failure, false);

      const isSupported = await isScreenAwakeSupported();
      assert.strictEqual(isSupported, true);
    });
  });

  describe("Case 6: Tùy chọn cài đặt người dùng (useAppSettingsStore)", () => {
    it("should default keepAwakeWhenOnline to true", () => {
      const store = useAppSettingsStore.getState();
      assert.strictEqual(
        store.keepAwakeWhenOnline,
        true,
        "Mặc định BẬT giữ màn hình sáng",
      );
    });

    it("should allow user to toggle and disable keep-awake to save battery", () => {
      const store = useAppSettingsStore.getState();

      store.setKeepAwakeWhenOnline(false);
      assert.strictEqual(
        useAppSettingsStore.getState().keepAwakeWhenOnline,
        false,
      );

      store.toggleKeepAwakeWhenOnline();
      assert.strictEqual(
        useAppSettingsStore.getState().keepAwakeWhenOnline,
        true,
      );
    });
  });
});
