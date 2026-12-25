const REFRESH_TOKEN_KEY = "eatzy_driver_refresh_token";

// Lazy-resolve native expo-secure-store to prevent Node.js test runner esbuild breakage
let secureStoreModule: typeof import("expo-secure-store") | null = null;

/** Whether this app was built with expo-secure-store (it has to be in the app's own package.json). */
const hasNativeModule = () =>
  Boolean((globalThis as { expo?: { modules?: Record<string, unknown> } }).expo?.modules?.ExpoSecureStore);

function getSecureStore(): typeof import("expo-secure-store") | null {
  if (secureStoreModule) return secureStoreModule;

  const isNodeTest =
    typeof process !== "undefined" &&
    (Boolean(process.env?.NODE_TEST_CONTEXT) || process.env?.NODE_ENV === "test");

  if (isNodeTest) return null;
  // Outside development, loading the package without its native part ends the app, even inside `try`
  if (!hasNativeModule()) return null;

  try {
    // Must stay a literal: Metro only bundles modules whose name it can read here
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    secureStoreModule = require("expo-secure-store") as typeof import("expo-secure-store");
    return secureStoreModule;
  } catch {
    return null;
  }
}

// In-memory fallback for unit testing environments (Node.js) or web
let memoryFallbackToken: string | null = null;

export const secureStorage = {
  async getRefreshToken(): Promise<string | null> {
    try {
      const ss = getSecureStore();
      if (!ss) {
        return memoryFallbackToken;
      }
      return await ss.getItemAsync(REFRESH_TOKEN_KEY, {
        keychainAccessible: ss.AFTER_FIRST_UNLOCK,
      });
    } catch {
      return memoryFallbackToken;
    }
  },

  async setRefreshToken(token: string): Promise<void> {
    try {
      const ss = getSecureStore();
      if (!ss) {
        memoryFallbackToken = token;
        return;
      }
      await ss.setItemAsync(REFRESH_TOKEN_KEY, token, {
        keychainAccessible: ss.AFTER_FIRST_UNLOCK,
      });
    } catch {
      memoryFallbackToken = token;
    }
  },

  async clearRefreshToken(): Promise<void> {
    try {
      const ss = getSecureStore();
      if (!ss) {
        memoryFallbackToken = null;
        return;
      }
      await ss.deleteItemAsync(REFRESH_TOKEN_KEY, {
        keychainAccessible: ss.AFTER_FIRST_UNLOCK,
      });
    } catch {
      memoryFallbackToken = null;
    }
  },

  /** Helper to reset in-memory state in tests */
  _resetMemoryFallback(): void {
    memoryFallbackToken = null;
  },
};
