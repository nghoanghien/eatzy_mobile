import assert from "node:assert/strict";
import test from "node:test";
import type { OrderResponse } from "@repo/types";
import { arrivalText, likelyNotes, stageHint, wayText } from "../stageInfo";

const NOW = Date.parse("2026-12-30T08:00:00Z");
const order = (rest: Partial<OrderResponse>) =>
  ({
    id: 1,
    orderStatus: "DRIVER_ASSIGNED",
    paymentMethod: "COD",
    totalAmount: 318_000,
    createdAt: "2026-12-30T07:50:00Z",
    orderItems: [{ quantity: 2 }, { quantity: 1 }],
    ...rest,
  }) as OrderResponse;
const way = { meters: 1_440, seconds: 350, at: NOW };

test("each state says what the driver needs right then", () => {
  assert.equal(stageHint(order({}), way, NOW).label, "Cooking for 10 min");
  assert.equal(stageHint(order({ preparingAt: "2026-12-30T07:56:00Z" }), way, NOW).label, "Cooking for 4 min");
  assert.equal(stageHint(order({ orderStatus: "READY" }), way, NOW).label, "Pick up 3 items");
  assert.equal(stageHint(order({ orderStatus: "PICKED_UP" }), way, NOW).label, `Arrive at ${arrivalText(way)}`);
  assert.equal(stageHint(order({ orderStatus: "PICKED_UP" }), null, NOW).label, "On the way");
  assert.equal(stageHint(order({ orderStatus: "ARRIVED" }), way, NOW).label, "Collect 318.000đ");
  assert.equal(stageHint(order({ orderStatus: "ARRIVED", paymentMethod: "SEPAY" }), way, NOW).label, "Already paid");
  assert.equal(stageHint(order({ workflowStatus: "PICKUP_PENDING" }), way, NOW).tone, "gray");
});

test("the way in meters or kilometers, and never no minutes", () => {
  assert.equal(wayText(way), "1.4 km · 6 min");
  assert.equal(wayText({ ...way, meters: 184, seconds: 12 }), "180 m · 1 min");
  assert.equal(wayText(null), "--");
});

test("round sums above the total, each once", () => {
  assert.deepEqual(likelyNotes(318_000), [320_000, 350_000, 400_000, 500_000]);
  assert.deepEqual(likelyNotes(300_000), [500_000]);
  assert.deepEqual(likelyNotes(495_000), [500_000]);
});
