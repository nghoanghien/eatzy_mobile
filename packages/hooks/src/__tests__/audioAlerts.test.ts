import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { detectNewPendingOrders } from "../useNewOrderAlert";
import { isOfferActive } from "../useOfferAlert";
import { shouldPlayMessageSound } from "../useMessageSound";

describe("Restaurant - New Order Alert Deduplication (detectNewPendingOrders)", () => {
  it("should suppress alert on initial load even if pending orders exist", () => {
    const existingOrders = [
      { id: "EAT-1", status: "pending" },
      { id: "EAT-2", status: "pending" },
      { id: "EAT-3", status: "in_progress" },
    ];

    const result = detectNewPendingOrders(existingOrders, new Set(), true);
    assert.strictEqual(result.hasNewOrders, false);
    assert.strictEqual(result.newlyDetectedIds.length, 0);
    assert.strictEqual(result.updatedSeenIds.has("EAT-1"), true);
    assert.strictEqual(result.updatedSeenIds.has("EAT-2"), true);
    assert.strictEqual(result.updatedSeenIds.has("EAT-3"), false);
  });

  it("should NOT trigger alert if list is refetched with the exact same orders", () => {
    const seenIds = new Set(["EAT-1", "EAT-2"]);
    const refetchedOrders = [
      { id: "EAT-1", status: "pending" },
      { id: "EAT-2", status: "pending" },
    ];

    const result = detectNewPendingOrders(refetchedOrders, seenIds, false);
    assert.strictEqual(result.hasNewOrders, false);
    assert.strictEqual(result.newlyDetectedIds.length, 0);
  });

  it("should trigger alert when a genuinely new pending order arrives", () => {
    const seenIds = new Set(["EAT-1", "EAT-2"]);
    const updatedOrders = [
      { id: "EAT-1", status: "pending" },
      { id: "EAT-2", status: "pending" },
      { id: "EAT-99", status: "pending" }, // Brand new!
    ];

    const result = detectNewPendingOrders(updatedOrders, seenIds, false);
    assert.strictEqual(result.hasNewOrders, true);
    assert.deepStrictEqual(result.newlyDetectedIds, ["EAT-99"]);
    assert.strictEqual(result.updatedSeenIds.has("EAT-99"), true);
  });

  it("should NOT trigger alert when an existing order changes to non-pending", () => {
    const seenIds = new Set(["EAT-1", "EAT-2"]);
    const updatedOrders = [
      { id: "EAT-1", status: "in_progress" }, // Cook accepted
      { id: "EAT-2", status: "pending" },
    ];

    const result = detectNewPendingOrders(updatedOrders, seenIds, false);
    assert.strictEqual(result.hasNewOrders, false);
  });
});

describe("Driver - Offer Alert Validity (isOfferActive)", () => {
  it("should return false if offer is null", () => {
    assert.strictEqual(isOfferActive(null), false);
  });

  it("should return false if countdown is zero or negative", () => {
    assert.strictEqual(isOfferActive({ id: "OFFER-1" }, 0), false);
    assert.strictEqual(isOfferActive({ id: "OFFER-1" }, -1), false);
  });

  it("should return false if expiresAt timestamp has elapsed", () => {
    const now = 1000000;
    const expiredOffer = { id: "OFFER-2", expiresAt: now - 5000 };
    assert.strictEqual(isOfferActive(expiredOffer, 10, now), false);
  });

  it("should return true for valid, unexpired offer with positive countdown", () => {
    const now = 1000000;
    const validOffer = { id: "OFFER-3", expiresAt: now + 15000 };
    assert.strictEqual(isOfferActive(validOffer, 15, now), true);
  });
});

describe("Customer - Chat Message Sound Logic (shouldPlayMessageSound)", () => {
  it("should return false for own messages", () => {
    const ownMessage = {
      id: "MSG-1",
      senderId: "CUSTOMER-USER-1",
      senderType: "CUSTOMER",
    };
    assert.strictEqual(
      shouldPlayMessageSound(ownMessage, "CUSTOMER-USER-1"),
      false
    );
  });

  it("should return false for duplicate messages already seen", () => {
    const seen = new Set(["MSG-1", "MSG-2"]);
    const duplicateMessage = {
      id: "MSG-2",
      senderId: "DRIVER-42",
      senderType: "DRIVER",
    };
    assert.strictEqual(
      shouldPlayMessageSound(duplicateMessage, "CUSTOMER-USER-1", seen),
      false
    );
  });

  it("should return true for newly received incoming messages from driver", () => {
    const seen = new Set(["MSG-1"]);
    const incomingMessage = {
      id: "MSG-99",
      senderId: "DRIVER-42",
      senderType: "DRIVER",
    };
    assert.strictEqual(
      shouldPlayMessageSound(incomingMessage, "CUSTOMER-USER-1", seen),
      true
    );
  });
});
