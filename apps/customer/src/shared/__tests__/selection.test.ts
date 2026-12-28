import assert from "node:assert/strict";
import test from "node:test";
import { createChoice, createSelection } from "../selection";

test("picks and drops one at a time, and tells who listens", () => {
  const selection = createSelection<number>();
  let told = 0;
  const stop = selection.subscribe(() => told++);
  selection.toggle(1);
  selection.toggle(2);
  selection.toggle(1);
  assert.deepEqual([...selection.get()], [2]);
  assert.equal(told, 3);
  selection.clear();
  assert.equal(selection.get().size, 0);
  selection.clear();
  assert.equal(told, 4, "nothing to clear, nothing to tell");
  stop();
  selection.toggle(3);
  assert.equal(told, 4);
});

test("a choice tells of another one only", () => {
  const choice = createChoice("restaurant");
  let told = 0;
  choice.subscribe(() => told++);
  choice.set("restaurant");
  assert.equal(told, 0);
  choice.set("driver");
  assert.equal(choice.get(), "driver");
  assert.equal(told, 1);
});
