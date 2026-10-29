import type { SoundName } from "./types";

const isNodeTestEnv =
  typeof process !== "undefined" &&
  (Boolean(process.env?.NODE_TEST_CONTEXT) || process.env?.NODE_ENV === "test");

/**
 * Static Sound Asset Registry for Eatzy Mobile.
 * Uses static require() so Metro bundler can bundle audio assets during prebuild.
 * In Node.js test environments, returns a mock asset reference to prevent Node from trying to parse binary WAV as JS.
 */
let registryCache: Record<SoundName, unknown> | null = null;

export function getSoundAsset(name: SoundName): unknown {
  if (isNodeTestEnv) {
    return { assetId: 1, name };
  }

  if (!registryCache) {
    try {
      registryCache = {
        newOrder: require("../../assets/sounds/new_order.wav"),
        driverOffer: require("../../assets/sounds/driver_offer.wav"),
        message: require("../../assets/sounds/message.wav"),
        confirm: require("../../assets/sounds/confirm.wav"),
      };
    } catch (err: unknown) {
      if (typeof __DEV__ !== "undefined" ? __DEV__ : process.env.NODE_ENV !== "production") {
        console.warn("[AlertSound] Failed to require audio assets statically:", err);
      }
      return null;
    }
  }

  return registryCache[name] ?? null;
}
