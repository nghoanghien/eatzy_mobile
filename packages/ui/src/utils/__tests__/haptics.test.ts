import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import type * as ExpoHaptics from "expo-haptics";
import {
  haptic,
  configureHaptics,
  setMockHaptics,
  resetHapticsState,
  setHapticsThrottleMs,
  type HapticsType,
} from "../haptics";
import { calculateThresholdCrossing } from "../swipeUtils";

describe("Eatzy Mobile - Haptics Utility Layer (Dependency Injected)", () => {
  let calls: {
    selection: number;
    impact: string[];
    notification: string[];
  };

  const createMockHaptics = (): HapticsType => {
    calls = {
      selection: 0,
      impact: [],
      notification: [],
    };

    return {
      selectionAsync: async () => {
        calls.selection++;
      },
      impactAsync: async (style?: ExpoHaptics.ImpactFeedbackStyle) => {
        if (style) calls.impact.push(style);
      },
      notificationAsync: async (type?: ExpoHaptics.NotificationFeedbackType) => {
        if (type) calls.notification.push(type);
      },
      ImpactFeedbackStyle: {
        Light: "light" as ExpoHaptics.ImpactFeedbackStyle.Light,
        Medium: "medium" as ExpoHaptics.ImpactFeedbackStyle.Medium,
        Heavy: "heavy" as ExpoHaptics.ImpactFeedbackStyle.Heavy,
        Rigid: "rigid" as ExpoHaptics.ImpactFeedbackStyle.Rigid,
        Soft: "soft" as ExpoHaptics.ImpactFeedbackStyle.Soft,
      },
      NotificationFeedbackType: {
        Success: "success" as ExpoHaptics.NotificationFeedbackType.Success,
        Warning: "warning" as ExpoHaptics.NotificationFeedbackType.Warning,
        Error: "error" as ExpoHaptics.NotificationFeedbackType.Error,
      },
    };
  };

  beforeEach(() => {
    resetHapticsState();
    setHapticsThrottleMs(0); // Disable throttle for base call tests
    configureHaptics({ isEnabled: () => true });
    const mock = createMockHaptics();
    setMockHaptics(mock);
  });

  it("should trigger selectionAsync on haptic.selection()", () => {
    haptic.selection();
    assert.strictEqual(calls.selection, 1);
  });

  it("should trigger impactAsync with correct styles on light, medium, heavy", () => {
    haptic.light();
    assert.deepStrictEqual(calls.impact, ["light"]);

    haptic.medium();
    assert.deepStrictEqual(calls.impact, ["light", "medium"]);

    haptic.heavy();
    assert.deepStrictEqual(calls.impact, ["light", "medium", "heavy"]);
  });

  it("should trigger notificationAsync with correct types on success, warning, error", () => {
    haptic.success();
    assert.deepStrictEqual(calls.notification, ["success"]);

    haptic.warning();
    assert.deepStrictEqual(calls.notification, ["success", "warning"]);

    haptic.error();
    assert.deepStrictEqual(calls.notification, ["success", "warning", "error"]);
  });

  it("should be NO-OP when hapticsEnabled is injected as false via configureHaptics", () => {
    configureHaptics({ isEnabled: () => false });

    haptic.selection();
    haptic.light();
    haptic.medium();
    haptic.success();
    haptic.warning();
    haptic.error();

    assert.strictEqual(calls.selection, 0);
    assert.strictEqual(calls.impact.length, 0);
    assert.strictEqual(calls.notification.length, 0);
  });

  it("should rate-limit rapid consecutive calls using configurable throttle", () => {
    setHapticsThrottleMs(100); // 100ms throttle

    haptic.selection(); // Allowed (1st call)
    haptic.selection(); // Throttled (ignored)
    haptic.selection(); // Throttled (ignored)

    assert.strictEqual(calls.selection, 1);
  });

  it("should never throw or crash when native module encounters an error", () => {
    setMockHaptics({
      selectionAsync: async () => {
        throw new Error("Native motor disconnected");
      },
      impactAsync: async () => {
        throw new Error("Hardware fault");
      },
      notificationAsync: async () => {
        throw new Error("Permission error");
      },
      ImpactFeedbackStyle: {} as unknown as typeof ExpoHaptics.ImpactFeedbackStyle,
      NotificationFeedbackType: {} as unknown as typeof ExpoHaptics.NotificationFeedbackType,
    });

    assert.doesNotThrow(() => {
      haptic.selection();
      haptic.light();
      haptic.success();
    });
  });
});

describe("SwipeToConfirm - Threshold Crossing Logic", () => {
  const threshold = 100;

  it("should NOT trigger when dragging below threshold", () => {
    const res = calculateThresholdCrossing(50, threshold, false);
    assert.strictEqual(res.shouldTrigger, false);
    assert.strictEqual(res.nowCrossed, false);
  });

  it("should trigger ONCE when crossing from below to above threshold", () => {
    const res = calculateThresholdCrossing(105, threshold, false);
    assert.strictEqual(res.shouldTrigger, true);
    assert.strictEqual(res.nowCrossed, true);
  });

  it("should NOT trigger repeatedly while staying above threshold", () => {
    // Already crossed
    const res = calculateThresholdCrossing(120, threshold, true);
    assert.strictEqual(res.shouldTrigger, false);
    assert.strictEqual(res.nowCrossed, true);
  });

  it("should reset crossed state when retreating below threshold without retriggering", () => {
    const res = calculateThresholdCrossing(80, threshold, true);
    assert.strictEqual(res.shouldTrigger, false);
    assert.strictEqual(res.nowCrossed, false);
  });

  it("should trigger again if user drags past threshold a second time", () => {
    // 1st time
    const res1 = calculateThresholdCrossing(105, threshold, false);
    assert.strictEqual(res1.shouldTrigger, true);
    assert.strictEqual(res1.nowCrossed, true);

    // Retreats
    const res2 = calculateThresholdCrossing(70, threshold, true);
    assert.strictEqual(res2.nowCrossed, false);

    // 2nd time past threshold
    const res3 = calculateThresholdCrossing(102, threshold, false);
    assert.strictEqual(res3.shouldTrigger, true);
    assert.strictEqual(res3.nowCrossed, true);
  });
});
