import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DiscountType } from "@repo/types";
import { discountOf, endAfter, toLocal, toUtc, usageOf } from "../voucher";

describe("campaigns", () => {
  it("keeps a time the same on its way to the form and back", () => {
    const utc = "2026-12-26T08:30:00.000Z";
    assert.equal(toUtc(toLocal(utc)), utc);
    assert.equal(toLocal(undefined), "");
    assert.equal(toUtc(""), "");
  });

  it("moves the end only when it is not after the start", () => {
    assert.equal(endAfter("2026-12-26T10:00", "2026-12-27T00:00"), "2026-12-27T00:00");
    assert.equal(endAfter("2026-12-26T10:00", "2026-12-26T10:00"), "2026-12-26T10:01");
    assert.equal(endAfter("2026-12-31T23:59", ""), "2027-01-01T00:00");
  });

  it("counts what was used, never less than nothing", () => {
    assert.deepEqual(usageOf({ totalQuantity: 1000, remainingQuantity: 250 }), {
      used: 750,
      total: 1000,
      share: 0.75,
      text: "750 / 1.000",
    });
    assert.equal(usageOf({ totalQuantity: 10, remainingQuantity: 20 }).used, 0);
    assert.equal(usageOf({ totalQuantity: 0, remainingQuantity: 0 }).share, 0);
  });

  it("says what a campaign gives", () => {
    assert.equal(discountOf({ discountType: DiscountType.PERCENTAGE, discountValue: 20 }), "20% off");
    assert.equal(discountOf({ discountType: DiscountType.FIXED, discountValue: 50000 }), "50k off");
    assert.equal(discountOf({ discountType: DiscountType.FREESHIP, discountValue: 0 }), "Free shipping");
  });
});
