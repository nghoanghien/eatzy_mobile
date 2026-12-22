import assert from "node:assert/strict";
import { test } from "node:test";
import { createFixtures } from "@repo/mock/restaurant/fixtures";
import { Traffic } from "@repo/mock/restaurant/traffic";

test("the kitchen of the sample data has orders that move on by themselves", () => {
  const { orders } = createFixtures(25);
  let now = Date.parse("2026-12-28T05:00:00Z");
  const told: number[] = [];
  const traffic = new Traffic(
    orders,
    1,
    () => now,
    (id) => told.push(id),
  );
  const count = (status: string) =>
    orders.filter((order) => order.restaurant.id === 1 && order.orderStatus === status).length;
  const run = (seconds: number) => {
    for (let i = 0; i < seconds; i++) {
      now += 1000;
      traffic.tick();
    }
  };
  assert.deepEqual([count("PENDING"), count("PREPARING"), count("READY")], [2, 2, 1]);
  run(26);
  assert.equal(count("PENDING"), 3);
  assert.ok(told.length > 0);
  assert.ok(orders.filter((order) => order.orderStatus === "PREPARING" && order.restaurant.id === 1)[0]!.driver);
  run(20);
  assert.equal(count("PICKED_UP"), 1);
  run(600);
  // Nobody took the new ones: they do not pile up, and the store alone makes them move on
  assert.equal(count("PENDING"), 4);
  assert.equal(count("PREPARING"), 2);
  assert.equal(count("PICKED_UP") + count("ARRIVED") + count("READY"), 0);
});
