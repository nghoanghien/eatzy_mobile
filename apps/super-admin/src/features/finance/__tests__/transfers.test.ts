import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { IncomingTransfer } from "@repo/types";
import { canCredit, isOpen, purposeOf, settledNote } from "../transfers";

const transfer = (change: Partial<IncomingTransfer>): IncomingTransfer => ({
  id: 1,
  amount: 90_000,
  content: "EATZY0004829103",
  paymentCode: "EATZY0004829103",
  referenceCode: "FT1",
  orderId: null,
  topUpId: null,
  status: "NEEDS_REVIEW",
  note: "The order costs 100000 VND",
  transferredAt: null,
  receivedAt: "2026-12-31T00:00:00Z",
  resolvedAt: null,
  ...change,
});

describe("bank transfers", () => {
  it("goes to a wallet only when it is known whose, and once", () => {
    assert.ok(canCredit(transfer({ orderId: 7 })));
    assert.ok(canCredit(transfer({ topUpId: 7 })));
    assert.ok(!canCredit(transfer({ status: "UNMATCHED" })));
    for (const status of ["MATCHED", "REFUNDED", "RESOLVED"] as const) {
      assert.ok(!canCredit(transfer({ orderId: 7, status })), status);
      assert.ok(!isOpen(transfer({ status })), status);
    }
  });
  it("says what it is for", () => {
    assert.equal(purposeOf(transfer({ orderId: 7 })), "Order #7");
    assert.equal(purposeOf(transfer({ topUpId: 8 })), "Wallet top-up #8");
    assert.equal(purposeOf(transfer({})), "Unknown");
  });
  it("keeps the reason next to what was done, as long as the server allows", () => {
    assert.equal(settledNote(transfer({}), true), "The order costs 100000 VND · Added to the wallet");
    assert.equal(settledNote(transfer({ note: null }), false), "Sent back outside Eatzy");
    assert.equal(settledNote(transfer({ note: "x".repeat(300) }), false).length, 255);
  });
});
