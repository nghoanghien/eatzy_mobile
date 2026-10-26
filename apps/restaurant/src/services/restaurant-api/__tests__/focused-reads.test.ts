import assert from "node:assert/strict";
import test from "node:test";
import {
  FocusedReads,
  type ReadClock,
} from "../../restaurant-sync/focusedReads";
const flush = () => new Promise((resolve) => setImmediate(resolve));
function fakeClock() {
  let id = 0;
  const jobs = new Map<number, { fn: () => void; ms: number }>();
  const clock: ReadClock = {
    set: (fn, ms) => {
      jobs.set(++id, { fn, ms });
      return id;
    },
    clear: (value) => {
      jobs.delete(value as number);
    },
  };
  return {
    clock,
    jobs,
    fire: () => {
      const entry = jobs.entries().next().value;
      if (!entry) throw Error("No timer");
      jobs.delete(entry[0]);
      entry[1].fn();
    },
  };
}
test("focused reads use one 2s timer, stop in background/offline/blur and immediately read on resume", async () => {
  const time = fakeClock();
  let calls = 0;
  const controller = new FocusedReads(async () => {
    calls++;
  }, time.clock);
  controller.setActive(true);
  controller.setActive(true);
  await flush();
  assert.equal(calls, 1);
  assert.equal(time.jobs.size, 1);
  assert.equal([...time.jobs.values()][0]?.ms, 2000);
  time.fire();
  await flush();
  assert.equal(calls, 2);
  controller.setActive(false);
  assert.equal(time.jobs.size, 0);
  controller.setActive(true);
  await flush();
  assert.equal(calls, 3);
  controller.stop();
  assert.equal(time.jobs.size, 0);
  controller.setActive(true);
  assert.equal(calls, 3);
});
test("slow reads do not overlap and late completion cannot revive a stopped screen", async () => {
  const time = fakeClock();
  let release!: () => void;
  let calls = 0;
  const controller = new FocusedReads(() => {
    calls++;
    return new Promise<void>((resolve) => {
      release = resolve;
    });
  }, time.clock);
  controller.setActive(true);
  assert.equal(calls, 1);
  assert.equal(time.jobs.size, 0);
  controller.setActive(false);
  controller.setActive(true);
  assert.equal(calls, 1);
  release();
  await flush();
  assert.equal(calls, 2);
  controller.stop();
  release();
  await flush();
  assert.equal(time.jobs.size, 0);
});
test("a failed read stays visible in the query and polling continues after two seconds", async () => {
  const time = fakeClock();
  let calls = 0;
  const controller = new FocusedReads(async () => {
    calls++;
    throw Error("503");
  }, time.clock);
  controller.setActive(true);
  await flush();
  assert.equal(time.jobs.size, 1);
  time.fire();
  await flush();
  assert.equal(calls, 2);
  controller.stop();
});
