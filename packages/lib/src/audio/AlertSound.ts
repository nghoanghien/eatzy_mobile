import { AUDIO_CONFIG } from "@repo/config";
import type {
  SoundName,
  LoopOptions,
  PlayOptions,
  AlertSoundConfig,
  MockAudioPlayer,
} from "./types";
import { getSoundAsset } from "./registry";

export interface ActiveLoopItem {
  key: string;
  soundName: SoundName;
  player: unknown;
  timeoutId: ReturnType<typeof setTimeout> | null;
  startTime: number;
  maxDurationMs: number;
  volume: number;
  isPausedDueToBackground: boolean;
}

const isDev =
  typeof __DEV__ !== "undefined"
    ? Boolean(__DEV__)
    : typeof process !== "undefined" && process.env?.NODE_ENV !== "production";

const isWebEnvironment =
  typeof globalThis !== "undefined" && "document" in globalThis;

const isNodeTestEnv =
  typeof process !== "undefined" &&
  (Boolean(process.env?.NODE_TEST_CONTEXT) || process.env?.NODE_ENV === "test");

// Dependency Injection callbacks
let isSoundEnabledFn: () => boolean = () => true;
let getSoundVolumeFn: () => number = () => 1.0;

// Native module or injected mock holder
let mockExpoAudio: {
  createAudioPlayer: (source: unknown) => MockAudioPlayer;
  setAudioModeAsync?: (mode: unknown) => Promise<void>;
} | null = null;

let isAudioModeConfigured = false;

// Active state tracking
const activeLoops = new Map<string, ActiveLoopItem>();
const preloadedPlayers = new Map<SoundName, unknown>();
const oneShotPlayers = new Set<unknown>();
const oneShotTimers = new Map<unknown, ReturnType<typeof setTimeout>>();

/**
 * Configure sound alert settings via Dependency Injection.
 * Decouples the alert engine from any specific store or MMKV implementation.
 */
export function configureAlertSound(config: AlertSoundConfig): void {
  if (config.isEnabled) {
    isSoundEnabledFn = config.isEnabled;
  }
  if (config.getVolume) {
    getSoundVolumeFn = config.getVolume;
  }
}

/**
 * Inject mock audio engine for unit tests.
 */
export function setMockExpoAudio(mock: typeof mockExpoAudio): void {
  mockExpoAudio = mock;
}

/**
 * Reset all active loops, preloaded players, and configuration state (for testing / teardown).
 */
export function resetAlertSoundState(): void {
  AlertSound.stopAll();
  preloadedPlayers.clear();
  mockExpoAudio = null;
  isAudioModeConfigured = false;
  isSoundEnabledFn = () => true;
  getSoundVolumeFn = () => 1.0;
}

/**
 * Resolve native expo-audio module lazily.
 */
function getExpoAudioModule() {
  if (mockExpoAudio) {
    return mockExpoAudio;
  }
  if (isWebEnvironment || isNodeTestEnv) {
    return null;
  }
  try {
    // Must stay a literal `require`: Metro only bundles modules whose name it can read here
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    return require("expo-audio");
  } catch (err: unknown) {
    if (isDev) {
      console.warn("[AlertSound] expo-audio module not available:", err);
    }
    return null;
  }
}

/**
 * Configure global audio mode according to AUDIO_CONFIG.
 * Enables silent-mode override on iOS and audio ducking on Android.
 */
async function ensureAudioModeConfigured(): Promise<void> {
  if (isAudioModeConfigured) return;
  try {
    const mod = getExpoAudioModule();
    if (mod?.setAudioModeAsync) {
      await mod.setAudioModeAsync({
        playsInSilentMode: AUDIO_CONFIG.AUDIO_MODE.playsInSilentMode,
        interruptionMode: "duckOthers",
        shouldPlayInBackground: AUDIO_CONFIG.AUDIO_MODE.staysActiveInBackground,
      });
      isAudioModeConfigured = true;
    }
  } catch (err: unknown) {
    if (isDev) {
      console.warn("[AlertSound] setAudioModeAsync failed:", err);
    }
  }
}

/** Players that were just released, see `releasePlayer`. */
const releasedPlayers = new Set<unknown>();
const RELEASED_KEPT_MS = 1_000;

/**
 * Safely release an AudioPlayer instance to prevent memory leaks.
 *
 * On Android `remove` alone leaves the native player running: it goes on reporting its
 * status until the garbage collector finds the player, and a report that arrives just
 * then closes the whole app. So it is released here, and kept until the last report is in.
 */
function releasePlayer(player: unknown): void {
  if (!player) return;
  try {
    const p = player as {
      pause?: () => void;
      remove?: () => void;
      release?: () => void;
    };
    p.pause?.();
    releasedPlayers.add(player);
    setTimeout(() => releasedPlayers.delete(player), RELEASED_KEPT_MS);
    p.remove?.();
    p.release?.();
  } catch (err: unknown) {
    if (isDev) {
      console.warn("[AlertSound] releasePlayer failed:", err);
    }
  }
}

function stopOneShots(): void {
  for (const timer of oneShotTimers.values()) clearTimeout(timer);
  oneShotTimers.clear();
  for (const player of oneShotPlayers) releasePlayer(player);
  oneShotPlayers.clear();
}

/**
 * Create a new player for a given sound asset.
 */
function instantiatePlayer(name: SoundName): unknown {
  const asset = getSoundAsset(name);
  if (!asset) {
    if (isDev) {
      console.warn(
        `[AlertSound] Missing asset for sound "${name}". Safe fallback.`,
      );
    }
    return null;
  }

  const mod = getExpoAudioModule();
  if (!mod?.createAudioPlayer) {
    if (isDev && !isNodeTestEnv) {
      console.warn(
        "[AlertSound] Native createAudioPlayer unavailable. Safe fallback.",
      );
    }
    return null;
  }

  try {
    return mod.createAudioPlayer(asset);
  } catch (err: unknown) {
    if (isDev) {
      console.warn(`[AlertSound] Failed to create player for "${name}":`, err);
    }
    return null;
  }
}

/**
 * Pure AlertSound Service for Eatzy Mobile.
 * Completely headless and non-UI.
 */
export const AlertSound = {
  /**
   * Preload key audio assets into memory to eliminate latency on first play.
   */
  async preload(
    names: SoundName[] = ["newOrder", "driverOffer", "message", "confirm"],
  ): Promise<void> {
    try {
      await ensureAudioModeConfigured();
      for (const name of names) {
        if (!preloadedPlayers.has(name)) {
          const player = instantiatePlayer(name);
          if (player) {
            preloadedPlayers.set(name, player);
          }
        }
      }
    } catch (err: unknown) {
      if (isDev) {
        console.warn("[AlertSound] preload failed:", err);
      }
    }
  },

  /**
   * Play a sound once (fire-and-forget). Never throws.
   */
  play(name: SoundName, options?: PlayOptions): void {
    if (!isSoundEnabledFn()) return;

    try {
      void ensureAudioModeConfigured();

      const player = instantiatePlayer(name) as {
        volume?: number;
        loop?: boolean;
        play?: () => void;
      } | null;

      if (!player) return;

      const baseVolume = getSoundVolumeFn();
      const relativeVolume = options?.volume ?? 1.0;
      if (typeof player.volume === "number") {
        player.volume = Math.max(0, Math.min(1, baseVolume * relativeVolume));
      }
      player.loop = false;
      player.play?.();

      oneShotPlayers.add(player);

      // Auto-cleanup one-shot player after conservative 10 seconds
      oneShotTimers.set(
        player,
        setTimeout(() => {
          oneShotTimers.delete(player);
          if (oneShotPlayers.delete(player)) releasePlayer(player);
        }, 10000),
      );
    } catch (err: unknown) {
      if (isDev) {
        console.warn(`[AlertSound] play("${name}") failed:`, err);
      }
    }
  },

  /**
   * Start looping a sound until explicitly stopped or until maxDurationMs ceiling is reached.
   * Prevents runaway alarms if kitchen tablet is unattended or driver abandons offer.
   */
  startLoop(name: SoundName, options: LoopOptions): void {
    if (!isSoundEnabledFn()) return;

    const {
      key,
      maxDurationMs = AUDIO_CONFIG.MAX_LOOP_DURATION_MS,
      volume = 1.0,
    } = options;

    // If already looping with the same key, do not create duplicate player
    if (activeLoops.has(key)) {
      return;
    }

    try {
      void ensureAudioModeConfigured();

      const player = instantiatePlayer(name) as {
        volume?: number;
        loop?: boolean;
        play?: () => void;
      } | null;

      if (!player) return;

      const baseVolume = getSoundVolumeFn();
      if (typeof player.volume === "number") {
        player.volume = Math.max(0, Math.min(1, baseVolume * volume));
      }
      player.loop = true;
      player.play?.();

      // Ceiling timer to prevent infinite ringing
      const timeoutId = setTimeout(() => {
        if (isDev) {
          console.warn(
            `[AlertSound] Loop "${key}" reached max duration (${maxDurationMs}ms). Auto-stopping.`,
          );
        }
        AlertSound.stopLoop(key);
      }, maxDurationMs);

      activeLoops.set(key, {
        key,
        soundName: name,
        player,
        timeoutId,
        startTime: Date.now(),
        maxDurationMs,
        volume,
        isPausedDueToBackground: false,
      });
    } catch (err: unknown) {
      if (isDev) {
        console.warn(
          `[AlertSound] startLoop("${name}", "${key}") failed:`,
          err,
        );
      }
    }
  },

  /**
   * Stop an active loop by key and release its player.
   */
  stopLoop(key: string): void {
    const item = activeLoops.get(key);
    if (!item) return;

    if (item.timeoutId) {
      clearTimeout(item.timeoutId);
    }

    releasePlayer(item.player);
    activeLoops.delete(key);
  },

  /**
   * Check if a loop is currently active.
   */
  isLoopActive(key: string): boolean {
    return activeLoops.has(key);
  },

  /**
   * Stop all active loops, one-shot sounds, and clear all timers.
   */
  stopAll(): void {
    for (const [key, item] of activeLoops.entries()) {
      if (item.timeoutId) {
        clearTimeout(item.timeoutId);
      }
      releasePlayer(item.player);
    }
    activeLoops.clear();

    stopOneShots();
  },

  /**
   * AppState Lifecycle: When app enters background, pause all active loops immediately.
   * Background alerts are handled by push notifications; foreground audio must silence.
   */
  handleAppBackground(): void {
    // Previews/one-shot sounds do not resume after leaving the application.
    stopOneShots();
    for (const item of activeLoops.values()) {
      try {
        const p = item.player as { pause?: () => void };
        p?.pause?.();
        item.isPausedDueToBackground = true;
      } catch (err: unknown) {
        if (isDev) {
          console.warn(
            "[AlertSound] Failed to pause player on background:",
            err,
          );
        }
      }
    }
  },

  /**
   * AppState Lifecycle: When app returns to foreground, resume active loops whose ceiling has not expired.
   */
  handleAppForeground(): void {
    if (!isSoundEnabledFn()) return;

    const now = Date.now();
    for (const [key, item] of activeLoops.entries()) {
      if (item.isPausedDueToBackground) {
        const elapsed = now - item.startTime;
        if (elapsed < item.maxDurationMs) {
          try {
            const p = item.player as { play?: () => void };
            p?.play?.();
            item.isPausedDueToBackground = false;
          } catch (err: unknown) {
            if (isDev) {
              console.warn(`[AlertSound] Failed to resume loop "${key}":`, err);
            }
          }
        } else {
          // Duration ceiling expired while in background -> auto stop
          AlertSound.stopLoop(key);
        }
      }
    }
  },
};
