import assert from "node:assert/strict";
import { test } from "node:test";
import type { CartItem } from "@repo/types";
import { createCartEdits, withEdits, type Edits } from "../cartEdits";

const line = (id: number, quantity: number, totalPrice: number) => ({ id, quantity, totalPrice }) as CartItem;
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

test("many taps are shown at once and sent as one", async () => {
  const edits = createCartEdits(20);
  const sent: Edits[] = [];
  const save = async (all: Edits) => void sent.push(all);
  for (const quantity of [3, 4, 5]) edits.set(7, 1, quantity, save);
  edits.set(7, 2, 0, save);
  assert.deepEqual(edits.get(), { 7: { 1: 5, 2: 0 } });
  assert.equal(sent.length, 0);
  await pause(50);
  assert.deepEqual(sent, [{ 1: 5, 2: 0 }]);
  assert.deepEqual(edits.get(), {});
});

test("a tap while the server is busy is kept and sent after it", async () => {
  const edits = createCartEdits(10);
  const sent: Edits[] = [];
  let answer = () => {};
  const save = (all: Edits) => {
    sent.push(all);
    return new Promise<void>((done) => (answer = done));
  };
  edits.set(7, 1, 3, save);
  await pause(40);
  edits.set(7, 1, 4, save);
  assert.deepEqual(edits.get(), { 7: { 1: 4 } });
  await pause(40);
  assert.equal(sent.length, 1);
  answer();
  await pause(10);
  assert.deepEqual(edits.get(), { 7: { 1: 4 } });
  answer();
  await pause(10);
  assert.deepEqual(sent, [{ 1: 3 }, { 1: 4 }]);
  assert.deepEqual(edits.get(), {});
});

test("going to the checkout does not wait for the pause", async () => {
  const edits = createCartEdits(10_000);
  const sent: Edits[] = [];
  edits.set(7, 1, 2, async (all) => void sent.push(all));
  await edits.flush(7);
  await edits.flush(7);
  assert.deepEqual(sent, [{ 1: 2 }]);
});

test("the price goes with the number, and nothing left takes the line out", () => {
  const items = [line(1, 2, 90_000), line(2, 1, 30_000)];
  assert.deepEqual(withEdits(items, { 1: 3, 2: 0 }), [line(1, 3, 135_000)]);
  assert.equal(withEdits(items), items);
});
