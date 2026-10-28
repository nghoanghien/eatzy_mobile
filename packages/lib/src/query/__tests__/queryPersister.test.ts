import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import type { Query, QueryKey } from "@tanstack/react-query";
import type { PersistedClient } from "@tanstack/react-query-persist-client";
import {
  shouldDehydrateQuery,
  createEatzyQueryPersister,
  clearPersistedQueryCache,
  EATZY_CACHE_KEY,
  EATZY_CACHE_BUSTER,
  CACHE_MAX_AGE,
  CACHE_STALE_TIME,
} from "../queryPersister";
import { createDefaultQueryClient } from "../queryClient";
import {
  createStorage,
  EATZY_QUERY_ID,
  type EatzyStorageInstance,
} from "@repo/store";

// Helper to construct a mock Query object satisfying TanStack Query's Query shape
function createMockQuery(
  queryKey: QueryKey,
  status: "success" | "error" | "pending" = "success",
  meta?: Record<string, unknown>
): Query {
  return {
    queryKey,
    state: {
      status,
      data: { test: true },
      error: null,
      dataUpdatedAt: Date.now(),
      errorUpdatedAt: 0,
      fetchFailureCount: 0,
      fetchFailureReason: null,
      fetchStatus: "idle",
      isInvalidated: false,
    },
    meta,
  } as unknown as Query;
}

describe("TanStack Query MMKV Persistence Architecture", () => {
  let mockStorage: EatzyStorageInstance;

  beforeEach(() => {
    mockStorage = createStorage(EATZY_QUERY_ID);
    mockStorage.clearAll();
  });

  describe("shouldDehydrateQuery Whitelist & Blacklist Policy", () => {
    it("should reject non-success queries (pending, error)", () => {
      const pendingQuery = createMockQuery(["restaurants"], "pending");
      const errorQuery = createMockQuery(["restaurants"], "error");

      assert.strictEqual(shouldDehydrateQuery(pendingQuery), false);
      assert.strictEqual(shouldDehydrateQuery(errorQuery), false);
    });

    it("should allow whitelisted catalog & content queries in success state", () => {
      const allowedKeys = [
        ["restaurants"],
        ["restaurant", "r123"],
        ["categories"],
        ["menu", "r123"],
        ["dishes"],
        ["home", "feed"],
        ["promotions"],
        ["profile", "basic"],
        ["favorites"],
        ["search", "pho bo"],
        ["system-configs"],
      ];

      for (const key of allowedKeys) {
        const query = createMockQuery(key, "success");
        assert.strictEqual(
          shouldDehydrateQuery(query),
          true,
          `Expected queryKey [${key.join(", ")}] to be whitelisted for offline caching`
        );
      }
    });

    it("should strictly reject blacklisted sensitive and realtime queries", () => {
      const forbiddenKeys = [
        ["auth", "me"],
        ["wallet", "balance"],
        ["driver-balance"],
        ["transactions"],
        ["orders", "active"],
        ["order-details", "o123"],
        ["messages"],
        ["chat", "driver_1"],
        ["location"],
        ["driver-location"],
        ["driver-status"],
        ["payment"],
        ["checkout", "session"],
      ];

      for (const key of forbiddenKeys) {
        const query = createMockQuery(key, "success");
        assert.strictEqual(
          shouldDehydrateQuery(query),
          false,
          `Expected sensitive queryKey [${key.join(", ")}] to be blacklisted from disk persistence`
        );
      }
    });

    it("should honor explicit meta.persist opt-in and opt-out flags", () => {
      // Opt-out a whitelisted query
      const optedOut = createMockQuery(["restaurants"], "success", { persist: false });
      assert.strictEqual(shouldDehydrateQuery(optedOut), false);

      // Opt-in a custom non-catalog query
      const optedIn = createMockQuery(["custom-offline-pack"], "success", { persist: true });
      assert.strictEqual(shouldDehydrateQuery(optedIn), true);

      // Even with meta: { persist: true }, failed query must NEVER be persisted
      const failedOptedIn = createMockQuery(["custom-offline-pack"], "error", { persist: true });
      assert.strictEqual(shouldDehydrateQuery(failedOptedIn), false);
    });
  });

  describe("QueryClient gcTime & staleTime Contract", () => {
    it("should guarantee gcTime >= maxAge (24 hours) while keeping staleTime at 5 minutes", () => {
      const client = createDefaultQueryClient();
      const queries = client.getDefaultOptions().queries;

      assert.ok(queries);
      assert.strictEqual(queries.staleTime, CACHE_STALE_TIME); // 5 minutes
      assert.strictEqual(queries.gcTime, CACHE_MAX_AGE); // 24 hours
      assert.ok(
        (queries.gcTime ?? 0) >= CACHE_MAX_AGE,
        "gcTime must be at least maxAge so queries aren't garbage collected before persistence"
      );
    });
  });

  describe("MMKV Persister Serialization & Cache Buster", () => {
    it("should serialize, persist, and restore cached queries using createEatzyQueryPersister", async () => {
      const persister = createEatzyQueryPersister({
        storageInstance: mockStorage,
        throttleTime: 0, // Instant for testing
      });

      const samplePersistedData: PersistedClient = {
        timestamp: Date.now(),
        buster: EATZY_CACHE_BUSTER,
        clientState: {
          mutations: [],
          queries: [
            {
              state: {
                data: [{ id: "r1", name: "Phở Gia Truyền" }],
                dataUpdatedAt: Date.now(),
                error: null,
                errorUpdatedAt: 0,
                fetchFailureCount: 0,
                fetchFailureReason: null,
                fetchStatus: "idle",
                isInvalidated: false,
                status: "success",
                dataUpdateCount: 1,
                errorUpdateCount: 0,
                fetchMeta: null,
              },
              queryKey: ["restaurants"],
              queryHash: '["restaurants"]',
              dehydratedAt: Date.now(),
            },
          ],
        },
      };

      // 1. Persist to storage
      persister.persistClient(samplePersistedData);

      // Allow next-tick throttle queue to flush
      await new Promise((resolve) => setTimeout(resolve, 20));

      // Verify raw storage content exists
      const rawStored = mockStorage.getString(EATZY_CACHE_KEY);
      assert.ok(rawStored, "MMKV must store the serialized cache");
      const parsed = JSON.parse(rawStored as string);
      assert.strictEqual(parsed.buster, EATZY_CACHE_BUSTER);

      // 2. Restore from storage
      const restored = await persister.restoreClient();
      assert.ok(restored && "buster" in restored && "clientState" in restored);
      assert.strictEqual(restored.buster, EATZY_CACHE_BUSTER);
      assert.strictEqual(restored.clientState.queries.length, 1);
      assert.strictEqual(restored.clientState.queries[0]?.queryKey[0], "restaurants");

      // 3. removeClient should wipe the key
      persister.removeClient();
      assert.strictEqual(mockStorage.getString(EATZY_CACHE_KEY), undefined);
    });

    it("should clear persisted query storage on clearPersistedQueryCache()", () => {
      mockStorage.set(EATZY_CACHE_KEY, JSON.stringify({ mock: "cache" }));
      assert.ok(mockStorage.getString(EATZY_CACHE_KEY));

      const client = createDefaultQueryClient();
      clearPersistedQueryCache(client);

      assert.strictEqual(mockStorage.getString(EATZY_CACHE_KEY), undefined);
    });
  });
});
