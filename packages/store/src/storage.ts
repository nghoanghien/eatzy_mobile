import type { StateStorage } from "zustand/middleware";
import type { MMKV } from "react-native-mmkv";

/**
 * Storage IDs used across Eatzy Mobile
 */
export const EATZY_STORE_ID = "eatzy-store";
export const EATZY_QUERY_ID = "eatzy-query";

/**
 * Common contract for Eatzy storage instances (MMKV or Memory fallback)
 */
export interface EatzyStorageInstance {
  readonly id: string;
  readonly isNative: boolean;
  getString: (key: string) => string | undefined;
  set: (key: string, value: string | number | boolean) => void;
  remove: (key: string) => boolean;
  /** Backwards compatibility alias for remove() */
  delete: (key: string) => boolean;
  clearAll: () => void;
  getAllKeys: () => string[];
  contains: (key: string) => boolean;
}

let hasWarnedMemoryFallback = false;

function warnMemoryFallbackOnce(error: unknown) {
  if (!hasWarnedMemoryFallback) {
    hasWarnedMemoryFallback = true;
    console.warn(
      "\n⚠️ [Eatzy Storage Warning]: react-native-mmkv native module is not available in this environment.\n" +
        "   (Common when running inside Expo Go, Web, or Dev without prebuilding native modules).\n" +
        "   👉 Falling back to in-memory storage for development only. Data will reset on app reload.\n" +
        "   👉 For native persistent storage, rebuild with: npx expo prebuild --clean / eas build\n" +
        `   👉 Root cause: ${error instanceof Error ? error.message : String(error)}\n`,
    );
  }
}

/**
 * In-memory fallback instance used strictly during __DEV__ (e.g. Expo Go / Web / Tests)
 */
class MemoryStorageInstance implements EatzyStorageInstance {
  readonly id: string;
  readonly isNative = false;
  private memory = new Map<string, string>();

  constructor(id: string) {
    this.id = id;
  }

  getString(key: string): string | undefined {
    return this.memory.get(key);
  }

  set(key: string, value: string | number | boolean): void {
    this.memory.set(key, String(value));
  }

  remove(key: string): boolean {
    return this.memory.delete(key);
  }

  delete(key: string): boolean {
    return this.remove(key);
  }

  clearAll(): void {
    this.memory.clear();
  }

  getAllKeys(): string[] {
    return Array.from(this.memory.keys());
  }

  contains(key: string): boolean {
    return this.memory.has(key);
  }
}

/**
 * Adapter wrapping a real native MMKV (v4.x) instance to provide unified API
 */
class NativeMMKVInstance implements EatzyStorageInstance {
  readonly id: string;
  readonly isNative = true;
  private mmkv: MMKV;

  constructor(id: string, mmkv: MMKV) {
    this.id = id;
    this.mmkv = mmkv;
  }

  getString(key: string): string | undefined {
    return this.mmkv.getString(key);
  }

  set(key: string, value: string | number | boolean): void {
    this.mmkv.set(key, value);
  }

  remove(key: string): boolean {
    const existed = this.mmkv.contains(key);
    this.mmkv.delete(key);
    return existed;
  }

  delete(key: string): boolean {
    return this.remove(key);
  }

  clearAll(): void {
    this.mmkv.clearAll();
  }

  getAllKeys(): string[] {
    return this.mmkv.getAllKeys();
  }

  contains(key: string): boolean {
    return this.mmkv.contains(key);
  }
}

// react-native-mmkv 3.x: the last line without Nitro (4.x needs a Nitro release that dropped RN 0.76).
// Safely resolve the native MMKV factory across Metro bundler and Test environments
type MMKVFactoryFn = (config?: { id?: string; path?: string; encryptionKey?: string }) => MMKV;

let nativeCreateMMKV: MMKVFactoryFn | null = null;
let nativeResolveError: unknown = null;

const isNodeTestEnv =
  typeof process !== "undefined" &&
  (Boolean(process.env?.NODE_TEST_CONTEXT) || process.env?.NODE_ENV === "test");

if (!isNodeTestEnv) {
  try {
    // Must stay a literal: Metro only bundles modules whose name it can read here
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mmkvModule = require("react-native-mmkv") as typeof import("react-native-mmkv");
    nativeCreateMMKV = (config) => new mmkvModule.MMKV(config?.id ? { ...config, id: config.id } : undefined);
  } catch (err) {
    nativeResolveError = err;
  }
}

// Registry caching instances by ID to prevent multiple open handles
const storageRegistry = new Map<string, EatzyStorageInstance>();

/**
 * Allow test environments (e.g. Jest / Node test) to override or mock MMKV factory
 */
export function setCustomMMKVFactory(factory: MMKVFactoryFn | null): void {
  nativeCreateMMKV = factory;
  storageRegistry.clear();
}

/**
 * Create or retrieve an MMKV storage instance by ID.
 * Uses separate instances (e.g. 'eatzy-store' for Zustand, 'eatzy-query' for TanStack Query).
 */
export function createStorage(id: string): EatzyStorageInstance {
  const existing = storageRegistry.get(id);
  if (existing) {
    return existing;
  }

  const isDev =
    typeof __DEV__ !== "undefined"
      ? Boolean(__DEV__)
      : process.env.NODE_ENV !== "production";

  try {
    if (nativeCreateMMKV) {
      const rawMMKV = nativeCreateMMKV({ id });
      const instance = new NativeMMKVInstance(id, rawMMKV);
      storageRegistry.set(id, instance);
      return instance;
    }
    throw (
      nativeResolveError ||
      new Error("react-native-mmkv native module failed to load")
    );
  } catch (error) {
    if (!isDev) {
      throw new Error(
        `[Eatzy Storage Fatal]: react-native-mmkv failed to initialize in production build for instance '${id}'. ` +
          `Persistent storage is required in release builds. Error: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    warnMemoryFallbackOnce(error);
    const fallbackInstance = new MemoryStorageInstance(id);
    storageRegistry.set(id, fallbackInstance);
    return fallbackInstance;
  }
}

/**
 * Check if the active storage instance is backed by real native MMKV
 */
export function isNativeMMKVActive(id: string = EATZY_STORE_ID): boolean {
  return createStorage(id).isNative;
}

/**
 * Pre-instantiated storage instance for Zustand global stores
 */
export const appStoreStorage = createStorage(EATZY_STORE_ID);

/**
 * Pre-instantiated storage instance for TanStack Query cache persistence
 */
export const queryClientStorage = createStorage(EATZY_QUERY_ID);

/**
 * Zustand-compatible StateStorage implementation backed by MMKV.
 * Usage:
 *   storage: createJSONStorage(() => zustandStorage)
 */
export const zustandStorage: StateStorage = {
  getItem: (name: string): string | null => {
    const value = appStoreStorage.getString(name);
    return value ?? null;
  },
  setItem: (name: string, value: string): void => {
    appStoreStorage.set(name, value);
  },
  removeItem: (name: string): void => {
    appStoreStorage.remove(name);
  },
};

/**
 * Clear a specific storage instance (e.g. on logout or cache purge)
 */
export function clearStorage(id: string): void {
  const instance = storageRegistry.get(id);
  if (instance) {
    instance.clearAll();
  }
}

/**
 * Clear all registered storage instances (Zustand stores, Query cache, etc.)
 */
export function clearAllStorage(): void {
  for (const instance of storageRegistry.values()) {
    instance.clearAll();
  }
}

// ==========================================
// Backwards Compatibility Aliases
// ==========================================
export const mobileStorage = zustandStorage;
export const mmkvStorage = zustandStorage;

export const createMMKVAdapter = (_custom?: unknown): StateStorage =>
  zustandStorage;
