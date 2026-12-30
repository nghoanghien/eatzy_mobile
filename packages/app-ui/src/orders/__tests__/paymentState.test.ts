import assert from "node:assert/strict";
import { test } from "node:test";
import { paymentStateOf } from "../paymentState";

test("money that was given back is not unpaid", () => {
  assert.equal(paymentStateOf({ paymentStatus: "REFUNDED", orderStatus: "REJECTED" }), "REFUNDED");
  assert.equal(paymentStateOf({ paymentStatus: "PAID", orderStatus: "DELIVERED" }), "PAID");
  assert.equal(paymentStateOf({ paymentStatus: "UNPAID", orderStatus: "PENDING" }), "UNPAID");
  assert.equal(paymentStateOf({ paymentStatus: "UNPAID", orderStatus: "REJECTED" }), "CANCELLED");
  assert.equal(paymentStateOf({ paymentStatus: "CANCELLED", orderStatus: "REJECTED" }), "CANCELLED");
});
