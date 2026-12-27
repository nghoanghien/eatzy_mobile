import assert from "node:assert/strict";
import { beforeEach, describe, it, mock } from "node:test";
import { createBuildQueue, type QueuedBuild } from "../buildQueue";

/** In steps, so that the clock is right within each timer. */
function pass(ms: number) {
  for (let i = 0; i < ms; i += 10) mock.timers.tick(10);
}

describe("createBuildQueue", () => {
  let queue: ReturnType<typeof createBuildQueue>;
  let started: string[];
  let builds: Record<string, QueuedBuild>;
  const add = (name: string, delay: number, isNear = () => true) => {
    builds[name] = queue.add({ delay, isNear, start: () => started.push(name) });
  };

  beforeEach(() => {
    mock.timers.reset();
    mock.timers.enable({ apis: ["setTimeout", "Date"], now: 1000 });
    queue = createBuildQueue();
    started = [];
    builds = {};
  });

  it("starts nothing before its time", () => {
    add("a", 1000);
    pass(900);
    assert.deepEqual(started, []);
    pass(300);
    assert.deepEqual(started, ["a"]);
  });

  it("builds one at a time, the earliest first, with a rest in between", () => {
    add("late", 700);
    add("early", 600);
    pass(3000);
    assert.deepEqual(started, ["early"]);
    builds.early!.done();
    pass(300);
    assert.deepEqual(started, ["early"]);
    pass(200);
    assert.deepEqual(started, ["early", "late"]);
  });

  it("takes what is on screen before what is not, as things are at that moment", () => {
    let isOpen = false;
    add("first", 500);
    add("hidden", 510, () => isOpen);
    add("shown", 900);
    pass(1200);
    builds.first!.done();
    pass(500);
    assert.deepEqual(started, ["first", "shown"]);
    add("shown too", 0);
    isOpen = true;
    builds.shown!.done();
    pass(500);
    assert.deepEqual(started, ["first", "shown", "hidden"]);
  });

  it("waits while the user is at it", () => {
    add("a", 500);
    pass(300);
    queue.touch(true);
    pass(3000);
    assert.deepEqual(started, []);
    queue.touch(false);
    pass(900);
    assert.deepEqual(started, []);
    pass(200);
    assert.deepEqual(started, ["a"]);
  });

  it("does not wait for ever for somebody who keeps tapping", () => {
    add("a", 0);
    for (let i = 0; i < 24; i++) {
      queue.touch(true);
      queue.touch(false);
      pass(500);
    }
    assert.deepEqual(started, ["a"]);
  });

  it("goes on when one is given up or never says it is done", () => {
    add("a", 0);
    add("b", 10);
    add("c", 20);
    add("d", 30);
    pass(500);
    builds.b!.giveUp();
    builds.a!.giveUp();
    pass(500);
    assert.deepEqual(started, ["a", "c"]);
    pass(4500);
    assert.deepEqual(started, ["a", "c", "d"]);
  });

  it("rests until JavaScript has nothing else to do", () => {
    add("a", 0);
    // Every tick comes late
    for (let i = 0; i < 10; i++) mock.timers.tick(200);
    assert.deepEqual(started, []);
    pass(500);
    assert.deepEqual(started, ["a"]);
  });
});
