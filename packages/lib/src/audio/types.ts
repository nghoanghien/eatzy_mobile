export type SoundName = "newOrder" | "driverOffer" | "message" | "confirm";

export interface LoopOptions {
  /**
   * Unique identifier key to identify and stop this specific loop instance
   */
  key: string;
  /**
   * Maximum loop duration ceiling in milliseconds.
   * If omitted, falls back to AUDIO_CONFIG.MAX_LOOP_DURATION_MS (60,000ms / 1 min).
   */
  maxDurationMs?: number;
  /**
   * Relative volume multiplier (0.0 - 1.0) for this playback
   */
  volume?: number;
}

export interface PlayOptions {
  /**
   * Relative volume multiplier (0.0 - 1.0)
   */
  volume?: number;
}

export interface AlertSoundConfig {
  /**
   * Synchronous getter checking whether sound is enabled by user settings
   */
  isEnabled?: () => boolean;
  /**
   * Synchronous getter returning relative volume multiplier (0.0 - 1.0)
   */
  getVolume?: () => number;
}

export interface MockAudioPlayer {
  playing: boolean;
  loop: boolean;
  volume: number;
  play: () => void;
  pause: () => void;
  remove?: () => void;
  release?: () => void;
}
