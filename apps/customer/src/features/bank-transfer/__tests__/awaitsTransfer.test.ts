import assert from "node:assert/strict";
import { test } from "node:test";
import { awaitsTransfer, awaitsVnpay, stageOf } from "../awaitsTransfer";

test("only a transfer that is still to come holds the order back", () => {
  const order = { orderStatus: "PENDING", workflowStatus: "WAITING_PAYMENT", paymentMethod: "SEPAY" };
  assert.ok(awaitsTransfer(order));
  assert.equal(stageOf(order), "UNPAID");
  assert.equal(stageOf({ ...order, workflowStatus: "ACTIVE" }), "PENDING");
  assert.equal(stageOf({ ...order, paymentMethod: "COD" }), "PENDING");
  assert.equal(stageOf({ ...order, orderStatus: "REJECTED" }), "REJECTED");
});

test("an order that is paid with VNPay waits for the money as well", () => {
  const order = { orderStatus: "PENDING", workflowStatus: "WAITING_PAYMENT", paymentMethod: "VNPAY" };
  assert.ok(awaitsVnpay(order));
  assert.ok(!awaitsTransfer(order));
  assert.equal(stageOf(order), "UNPAID");
  assert.equal(stageOf({ ...order, workflowStatus: "ACTIVE" }), "PENDING");
});
