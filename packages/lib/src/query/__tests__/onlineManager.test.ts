import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isNetInfoOnline, type MinimalNetworkState } from "../isNetInfoOnline";
import { resolveIsMockMode, createDefaultQueryClient } from "../queryClient";

describe("NetInfo & TanStack Query Online Architecture", () => {
  describe("isNetInfoOnline", () => {
    it("should return false when state is undefined or null", () => {
      assert.strictEqual(isNetInfoOnline(undefined), false);
      assert.strictEqual(isNetInfoOnline(null), false);
    });

    it("should return false when empty object is passed", () => {
      const state: MinimalNetworkState = {};
      assert.strictEqual(isNetInfoOnline(state), false);
    });

    it("should return false when isConnected is false (e.g., Airplane mode)", () => {
      assert.strictEqual(
        isNetInfoOnline({ isConnected: false, isInternetReachable: false }),
        false
      );
      assert.strictEqual(
        isNetInfoOnline({ isConnected: false, isInternetReachable: true }),
        false
      );
      assert.strictEqual(
        isNetInfoOnline({ isConnected: false, isInternetReachable: null }),
        false
      );
    });

    it("should return false when connected to local network but internet is unreachable (e.g., Captive portal / No WAN)", () => {
      assert.strictEqual(
        isNetInfoOnline({ isConnected: true, isInternetReachable: false }),
        false
      );
    });

    it("should return true when connected and internet is verified reachable", () => {
      assert.strictEqual(
        isNetInfoOnline({ isConnected: true, isInternetReachable: true }),
        true
      );
    });

    it("should return true when isConnected is true and isInternetReachable is null (CRITICAL: App startup optimistic state)", () => {
      // NetInfo on iOS/Android initializes isInternetReachable to null before the reachability ping finishes.
      // Must NOT treat null as offline, otherwise UI flashes offline banner on cold start.
      assert.strictEqual(
        isNetInfoOnline({ isConnected: true, isInternetReachable: null }),
        true
      );
    });

    it("should return false when isConnected is null or undefined even if isInternetReachable is true or null", () => {
      assert.strictEqual(
        isNetInfoOnline({ isConnected: null, isInternetReachable: true }),
        false
      );
      assert.strictEqual(
        isNetInfoOnline({ isConnected: null, isInternetReachable: null }),
        false
      );
      assert.strictEqual(
        isNetInfoOnline({ isConnected: undefined, isInternetReachable: true }),
        false
      );
    });
  });

  describe("resolveIsMockMode & QueryClient networkMode", () => {
    it("should resolve explicit mock flags properly", () => {
      assert.strictEqual(resolveIsMockMode(true), true);
      assert.strictEqual(resolveIsMockMode(false), false);
    });

    it("should set networkMode to 'always' and retry to 0 when in mock mode", () => {
      const client = createDefaultQueryClient({ isMock: true });
      const queryDefaults = client.getDefaultOptions().queries;
      const mutationDefaults = client.getDefaultOptions().mutations;

      // In mock mode, requests hit in-memory mockAdapter so offline must not pause queries/mutations
      assert.strictEqual(queryDefaults?.networkMode, "always");
      assert.strictEqual(mutationDefaults?.networkMode, "always");
      assert.strictEqual(queryDefaults?.retry, 0);
    });

    it("should set networkMode to 'online' and retry to 2 in real production mode", () => {
      const client = createDefaultQueryClient({ isMock: false });
      const queryDefaults = client.getDefaultOptions().queries;
      const mutationDefaults = client.getDefaultOptions().mutations;

      // In real mode, queries pause when offline and retry on failure
      assert.strictEqual(queryDefaults?.networkMode, "online");
      assert.strictEqual(mutationDefaults?.networkMode, "online");
      assert.strictEqual(queryDefaults?.retry, 2);
    });

    it("should allow custom networkMode override", () => {
      const client = createDefaultQueryClient({ networkMode: "offlineFirst" });
      const queryDefaults = client.getDefaultOptions().queries;
      assert.strictEqual(queryDefaults?.networkMode, "offlineFirst");
    });
  });
});


