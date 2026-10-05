import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister";
import type { Query, QueryClient } from "@tanstack/react-query";
import {
  queryClientStorage,
  clearStorage,
  EATZY_QUERY_ID,
  type EatzyStorageInstance,
} from "@repo/store";

/**
 * Storage key used to persist the TanStack Query offline cache into MMKV.
 */
export const EATZY_CACHE_KEY = "eatzy-rq-cache";

/**
 * Cache buster string. Increment this version whenever API data contracts
 * or schemas change incompatibly to automatically invalidate stale disk caches.
 */
export const EATZY_CACHE_BUSTER = "eatzy-cache-v1";

/**
 * Maximum cache age on disk: 24 hours.
 */
export const CACHE_MAX_AGE = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Cache stale time: 5 minutes.
 * (Queries older than 5m are marked stale and re-fetched in background when online).
 */
export const CACHE_STALE_TIME = 5 * 60 * 1000; // 5 minutes

/**
 * Throttle time for MMKV disk writes: 1000ms.
 * Batches multiple query changes to prevent excessive disk I/O.
 */
export const CACHE_THROTTLE_TIME = 1000;

/**
 * Whitelist prefixes for queries that are safe and recommended to persist to MMKV for offline access.
 * - restaurants / restaurant: restaurant listing, restaurant details
 * - categories / category: food categories (Phở, Cơm, etc.)
 * - menu / dishes / dish: restaurant dishes, menu items
 * - home / feed: homepage feed, banners, recommended sections
 * - promotions / promotion: discounts, vouchers list
 * - profile / user-profile: basic user profile (name, avatar, phone - NEVER tokens)
 * - favorites / favorite: user's saved favorite restaurants/dishes
 * - search / search-suggestions: search keywords and trending suggestions
 * - system-configs / config: global system configurations (commission rate, support info)
 */
export const PERSIST_WHITELIST_PREFIXES = [
  "restaurants",
  "restaurant",
  "categories",
  "category",
  "menu",
  "dishes",
  "dish",
  "home",
  "feed",
  "promotions",
  "promotion",
  "profile",
  "user-profile",
  "favorites",
  "favorite",
  "search",
  "search-suggestions",
  "system-configs",
  "config",
] as const;

/**
 * Blacklist prefixes for queries that must NEVER be persisted to disk.
 * - auth: authentication tokens, sensitive credentials (managed separately by SecureStore)
 * - wallet / driver-balance / balance: sensitive financial data, wallet balances
 * - transactions / transaction: transaction history with banking/financial data
 * - orders / order-details: active and realtime delivery orders
 * - messages / chat: real-time conversation messages
 * - location / driver-location / driver-status: real-time GPS locations and driver availability
 * - payment / checkout: credit card tokens, checkout session data
 */
export const PERSIST_BLACKLIST_PREFIXES = [
  "auth",
  "wallet",
  "driver-balance",
  "balance",
  "transactions",
  "transaction",
  "orders",
  "order-details",
  "messages",
  "chat",
  "location",
  "driver-location",
  "driver-status",
  "payment",
  "checkout",
] as const;

/**
 * Synchronous client storage adapter for MMKV satisfying createSyncStoragePersister contract.
 */
export function createMMKVSyncStorage(instance: EatzyStorageInstance = queryClientStorage) {
  return {
    getItem: (key: string): string | null => {
      const value = instance.getString(key);
      return value ?? null;
    },
    setItem: (key: string, value: string): void => {
      instance.set(key, value);
    },
    removeItem: (key: string): void => {
      instance.remove(key);
    },
  };
}

/**
 * Options for configuring the TanStack Query MMKV persister.
 */
export interface EatzyPersisterOptions {
  storageInstance?: EatzyStorageInstance;
  key?: string;
  throttleTime?: number;
}

/**
 * Factory creating the MMKV Sync Storage Persister for TanStack Query.
 */
export function createEatzyQueryPersister(options?: EatzyPersisterOptions) {
  const instance = options?.storageInstance ?? queryClientStorage;
  const key = options?.key ?? EATZY_CACHE_KEY;
  const throttleTime = options?.throttleTime ?? CACHE_THROTTLE_TIME;

  return createSyncStoragePersister({
    storage: createMMKVSyncStorage(instance),
    key,
    throttleTime,
  });
}

/**
 * Evaluates whether a query should be serialized and persisted to MMKV storage.
 *
 * Rules:
 * 1. Must be in 'success' state (never persist pending queries or errors).
 * 2. Explicit `query.meta.persist === false` immediately excludes.
 * 3. Explicit `query.meta.persist === true` immediately includes.
 * 4. Checks against PERSIST_BLACKLIST_PREFIXES (financial, auth, realtime orders).
 * 5. Checks against PERSIST_WHITELIST_PREFIXES (catalogs, restaurants, menus).
 * 6. Defaults to `false` for maximum security and data hygiene.
 */
export function shouldDehydrateQuery(query: Query): boolean {
  // 1. Only persist successful queries
  if (query.state.status !== "success") {
    return false;
  }

  // 2. Explicit opt-out via query meta
  if (query.meta?.persist === false) {
    return false;
  }

  // 3. Explicit opt-in via query meta
  if (query.meta?.persist === true) {
    return true;
  }

  // 4. Inspect queryKey prefix
  const firstKey = query.queryKey[0];
  if (typeof firstKey !== "string") {
    return false;
  }

  const normalizedKey = firstKey.toLowerCase();

  // 5. If blacklisted, reject immediately
  const isBlacklisted = PERSIST_BLACKLIST_PREFIXES.some(
    (blacklisted) => normalizedKey === blacklisted || normalizedKey.startsWith(`${blacklisted}-`)
  );
  if (isBlacklisted) {
    return false;
  }

  // 6. If whitelisted, allow
  const isWhitelisted = PERSIST_WHITELIST_PREFIXES.some(
    (whitelisted) => normalizedKey === whitelisted || normalizedKey.startsWith(`${whitelisted}-`)
  );
  return isWhitelisted;
}

/**
 * Clears the persisted query cache in MMKV and optionally clears in-memory QueryClient.
 * Call this on user logout or when switching accounts to prevent data leaking.
 */
export function clearPersistedQueryCache(client?: QueryClient): void {
  try {
    if (client) {
      client.clear();
    }
  } catch {
    // ignore
  }
  try {
    clearStorage(EATZY_QUERY_ID);
  } catch {
    // ignore
  }
}
