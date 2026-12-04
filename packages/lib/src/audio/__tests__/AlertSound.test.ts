import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  AlertSound,
  configureAlertSound,
  setMockExpoAudio,
  resetAlertSoundState,
} from "../AlertSound";
import type { MockAudioPlayer } from "../types";

describe("Eatzy Mobile - AlertSound Audio Engine", () => {
  let createdPlayers: {
    source: unknown;
    playCalls: number;
    pauseCalls: number;
    removeCalls: number;
    releaseCalls: number;
    loop: boolean;
    volume: number;
    playing: boolean;
  }[] = [];

  const createMockAudio = () => {
    createdPlayers = [];
    return {
      createAudioPlayer: (source: unknown): MockAudioPlayer => {
        const record = {
          source,
          playCalls: 0,
          pauseCalls: 0,
          removeCalls: 0,
          releaseCalls: 0,
          loop: false,
          volume: 1.0,
          playing: false,
        };
        createdPlayers.push(record);

        return {
          get loop() {
            return record.loop;
          },
          set loop(val: boolean) {
            record.loop = val;
          },
          get volume() {
            return record.volume;
          },
          set volume(val: number) {
            record.volume = val;
          },
          get playing() {
            return record.playing;
          },
          play: () => {
            record.playCalls++;
            record.playing = true;
          },
          pause: () => {
            record.pauseCalls++;
            record.playing = false;
          },
          remove: () => {
            record.removeCalls++;
            record.playing = false;
          },
          release: () => {
            // A player that was released cannot be removed any more
            assert.strictEqual(record.removeCalls, 1);
            record.releaseCalls++;
          },
        };
      },
      setAudioModeAsync: async () => {},
    };
  };

  beforeEach(() => {
    resetAlertSoundState();
    setMockExpoAudio(createMockAudio());
    configureAlertSound({ isEnabled: () => true, getVolume: () => 1.0 });
  });

  it("should play a sound once with loop set to false", () => {
    AlertSound.play("confirm");
    assert.strictEqual(createdPlayers.length, 1);
    assert.strictEqual(createdPlayers[0]?.playCalls, 1);
    assert.strictEqual(createdPlayers[0]?.loop, false);
  });

  it("should start a repeating loop and stop when stopLoop is called", () => {
    AlertSound.startLoop("newOrder", { key: "kds_test" });
    assert.strictEqual(createdPlayers.length, 1);
    assert.strictEqual(createdPlayers[0]?.playCalls, 1);
    assert.strictEqual(createdPlayers[0]?.loop, true);
    assert.strictEqual(AlertSound.isLoopActive("kds_test"), true);

    AlertSound.stopLoop("kds_test");
    assert.strictEqual(createdPlayers[0]?.pauseCalls, 1);
    assert.strictEqual(createdPlayers[0]?.removeCalls, 1);
    assert.strictEqual(AlertSound.isLoopActive("kds_test"), false);
  });

  it("releases the native player at once instead of leaving it to the garbage collector", () => {
    AlertSound.startLoop("newOrder", { key: "released" });
    AlertSound.play("confirm");
    AlertSound.stopAll();
    assert.deepStrictEqual(
      createdPlayers.map((player) => player.releaseCalls),
      [1, 1],
    );
  });

  it("should prevent duplicate loop creation for the same key", () => {
    AlertSound.startLoop("newOrder", { key: "dup_key" });
    AlertSound.startLoop("newOrder", { key: "dup_key" });
    AlertSound.startLoop("newOrder", { key: "dup_key" });

    assert.strictEqual(createdPlayers.length, 1);
    assert.strictEqual(createdPlayers[0]?.playCalls, 1);
  });

  it("should auto-stop loop when maxDurationMs ceiling is reached", async () => {
    const ceilingMs = 40;
    AlertSound.startLoop("driverOffer", {
      key: "timeout_key",
      maxDurationMs: ceilingMs,
    });
    assert.strictEqual(AlertSound.isLoopActive("timeout_key"), true);

    // Wait past ceiling duration
    await new Promise((resolve) => setTimeout(resolve, 60));

    assert.strictEqual(AlertSound.isLoopActive("timeout_key"), false);
    assert.strictEqual(createdPlayers[0]?.removeCalls, 1);
  });

  it("should be completely silent when sound is disabled via configureAlertSound", () => {
    configureAlertSound({ isEnabled: () => false });

    AlertSound.play("confirm");
    AlertSound.startLoop("newOrder", { key: "disabled_key" });

    assert.strictEqual(createdPlayers.length, 0);
    assert.strictEqual(AlertSound.isLoopActive("disabled_key"), false);
  });

  it("should scale volume according to getVolume multiplier", () => {
    configureAlertSound({
      isEnabled: () => true,
      getVolume: () => 0.5,
    });

    AlertSound.play("message", { volume: 0.8 });
    // 0.5 * 0.8 = 0.4
    assert.strictEqual(createdPlayers.length, 1);
    assert.strictEqual(createdPlayers[0]?.volume, 0.4);
  });

  it("should pause loops on app background and resume on app foreground", () => {
    AlertSound.startLoop("newOrder", {
      key: "bg_test",
      maxDurationMs: 5000,
    });
    assert.strictEqual(createdPlayers[0]?.playCalls, 1);

    // App moves to background
    AlertSound.handleAppBackground();
    assert.strictEqual(createdPlayers[0]?.pauseCalls, 1);

    // App returns to foreground
    AlertSound.handleAppForeground();
    assert.strictEqual(createdPlayers[0]?.playCalls, 2);

    AlertSound.stopLoop("bg_test");
  });

  it("releases a one-shot preview on background and does not replay or release it twice", () => {
    AlertSound.play("newOrder");
    assert.equal(createdPlayers[0]?.playing, true);
    AlertSound.handleAppBackground();
    assert.equal(createdPlayers[0]?.playing, false);
    assert.equal(createdPlayers[0]?.removeCalls, 1);
    AlertSound.handleAppForeground();
    AlertSound.stopAll();
    assert.equal(createdPlayers[0]?.playCalls, 1);
    assert.equal(createdPlayers[0]?.removeCalls, 1);
  });

  it("should stop all active loops on stopAll()", () => {
    AlertSound.startLoop("newOrder", { key: "kds_1" });
    AlertSound.startLoop("driverOffer", { key: "offer_1" });
    assert.strictEqual(AlertSound.isLoopActive("kds_1"), true);
    assert.strictEqual(AlertSound.isLoopActive("offer_1"), true);

    AlertSound.stopAll();
    assert.strictEqual(AlertSound.isLoopActive("kds_1"), false);
    assert.strictEqual(AlertSound.isLoopActive("offer_1"), false);
    assert.strictEqual(createdPlayers[0]?.removeCalls, 1);
    assert.strictEqual(createdPlayers[1]?.removeCalls, 1);
  });

  it("should never throw or crash when native audio module encounters an error", () => {
    setMockExpoAudio({
      createAudioPlayer: () => {
        throw new Error("Hardware audio DAC unavailable");
      },
      setAudioModeAsync: async () => {
        throw new Error("Audio session failure");
      },
    });

    assert.doesNotThrow(() => {
      AlertSound.play("confirm");
      AlertSound.startLoop("newOrder", { key: "error_key" });
      AlertSound.stopLoop("error_key");
      AlertSound.stopAll();
    });
  });
});
