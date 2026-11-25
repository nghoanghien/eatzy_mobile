import assert from "node:assert/strict";
import test from "node:test";
import type { OrderResponse } from "@repo/types";
import { isWorking, netEarningOf, sortOut, stageOf } from "../driverOrder";

const order = (rest: Partial<OrderResponse>) => ({ id: 1, orderStatus: "PREPARING", deliveryFee: 20_000, ...rest }) as OrderResponse;

test("an order with an answer is active, one without is on offer", () => {
  const offer = order({ id: 1, orderStatus: "PREPARING", assignedAt: "2026-12-27T08:00:00Z" });
  const old = order({ id: 2, orderStatus: "PREPARING" });
  const active = order({ id: 3, orderStatus: "PICKED_UP" });
  assert.deepEqual(sortOut([]), { active: null, offer: null });
  assert.equal(sortOut([offer]).offer?.id, 1);
  assert.equal(sortOut([old]).offer?.id, 2);
  assert.deepEqual(sortOut([offer, active]), { active, offer: null });
  // Offered while the store has finished it already
  assert.equal(sortOut([order({ orderStatus: "READY", assignedAt: "2026-12-27T08:00:00Z" })]).active, null);
});

test("the server says what the driver earns, and until then it is the fee less the share", () => {
  assert.equal(netEarningOf(order({ driverNetEarning: 9_000 }), 80), 9_000);
  assert.equal(netEarningOf(order({ driverNetEarning: 0 }), 80), 0);
  assert.equal(netEarningOf(order({}), 80), 4_000);
});

test("a step in progress and an unknown status", () => {
  assert.equal(isWorking(order({ workflowStatus: "PICKUP_PENDING" })), true);
  assert.equal(isWorking(order({ workflowStatus: "PICKED_UP" })), false);
  assert.equal(stageOf(order({ orderStatus: "SOMETHING" })), "DRIVER_ASSIGNED");
});
