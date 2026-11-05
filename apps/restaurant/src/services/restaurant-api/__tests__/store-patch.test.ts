import assert from "node:assert/strict";
import test from "node:test";
import { validateStorePatch } from "../store";
test("store partial updates reject owner/status/counters and preserve explicit zero/empty values", () => {
  assert.deepEqual(
    validateStorePatch({ description: "", latitude: 0, longitude: 0 }),
    { description: "", latitude: 0, longitude: 0 },
  );
  assert.deepEqual(
    validateStorePatch({ name: " Quán mới ", description: undefined }),
    { name: "Quán mới" },
  );
  for (const patch of [
    {},
    { id: 1 },
    { owner: { id: 102 } },
    { status: "OPEN" },
    { commissionRate: 0 },
    { reviewCount: 0 },
    { email: "wrong@example.test" },
    { latitude: 0 },
    { latitude: null, longitude: null },
    { schedule: "broken" },
    { contactPhone: "------" },
  ])
    assert.throws(() => validateStorePatch(patch));
  assert.doesNotThrow(() => validateStorePatch({ schedule: "[]" }));
});
