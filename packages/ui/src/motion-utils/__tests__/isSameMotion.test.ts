import assert from "node:assert/strict";
import { test } from "node:test";
import { isSameMotion } from "../isSameMotion";

test("inline objects with the same content are the same motion", () => {
  assert.ok(isSameMotion({ opacity: 1, scale: [1, 1.2, 1] }, { opacity: 1, scale: [1, 1.2, 1] }));
  const easing = (t: number) => t;
  assert.ok(
    isSameMotion(
      { type: "timing", easing, opacity: { duration: 3 } },
      { type: "timing", easing, opacity: { duration: 3 } },
    ),
  );
});

test("any difference is a new motion", () => {
  assert.ok(!isSameMotion({ opacity: 1 }, { opacity: 0 }));
  assert.ok(!isSameMotion({ opacity: 1 }, { opacity: 1, scale: 1 }));
  assert.ok(!isSameMotion({ opacity: undefined }, { scale: undefined }));
  assert.ok(!isSameMotion([1], { 0: 1 }));
  assert.ok(!isSameMotion(undefined, { opacity: 1 }));
  assert.ok(!isSameMotion({ easing: () => 1 }, { easing: () => 1 }));
});

test("shared values are compared by identity", () => {
  const shared = { value: 1 };
  assert.ok(isSameMotion(shared, shared));
  assert.ok(!isSameMotion(shared, { value: 1 }));
});
