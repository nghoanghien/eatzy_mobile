import { test } from "node:test";
import assert from "node:assert/strict";
import { ageOn } from "../ageOn";

test("a year counts from the birthday on", () => {
  assert.equal(ageOn(new Date(2026, 4, 9), "2000-05-10"), 25);
  assert.equal(ageOn(new Date(2026, 4, 10), "2000-05-10"), 26);
  assert.equal(ageOn(new Date(2026, 0, 31), "2000-12-01"), 25);
});
