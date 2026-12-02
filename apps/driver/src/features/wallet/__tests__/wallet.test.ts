import assert from "node:assert/strict";
import test from "node:test";
import { getWalletTransactionTitle } from "@repo/types";
import { suggest, typeKey } from "@repo/app-ui/src/kit/amount";
import { flowQuestion } from "../wallet";

test("a key adds a digit, and is refused above the limit", () => {
  assert.equal(typeKey(0, "5", 99_999_999), 5);
  assert.equal(typeKey(5, "000", 99_999_999), 5_000);
  assert.equal(typeKey(0, "000", 99_999_999), 0);
  assert.equal(typeKey(5_000, "delete", 1), 500);
  assert.equal(typeKey(5, "delete", 1), 0);
  assert.equal(typeKey(9_999_999, "99", 99_999_999), null);
});

test("the suggestions start at the least amount and stay below the limit", () => {
  assert.deepEqual(suggest(0, 99_999_999), [50_000, 100_000, 500_000]);
  assert.deepEqual(suggest(0, 60_000), [50_000]);
  assert.deepEqual(suggest(5, 99_999_999), [50_000, 500_000, 5_000_000]);
  assert.deepEqual(suggest(20_000, 99_999_999), [200_000, 2_000_000]);
});

test("a search cannot end the text of the filter", () => {
  assert.equal(flowQuestion("ALL", ""), undefined);
  assert.equal(flowQuestion("ALL", "a' or '1"), "description ~~ 'a\\' or \\'1'");
  assert.match(flowQuestion("IN", "") ?? "", /^transactionType in \['/);
});

test("a type that the server wrote into the description is shown by its name", () => {
  const titleOf = (description: string | null, transactionType = "DELIVERY_EARNING") =>
    getWalletTransactionTitle({ description, transactionType });
  assert.equal(titleOf("RESTAURANT_EARNING for order #12"), "Restaurant Earning for order #12");
  assert.equal(titleOf("PAYMENT for order #12"), "Payment for order #12");
  assert.equal(titleOf("Payment for order #12"), "Payment for order #12");
  assert.equal(titleOf("COD payment received from order #12"), "COD payment received from order #12");
  assert.equal(titleOf("  "), "Delivery Earning");
  assert.equal(titleOf(null, "SOMETHING_NEW"), "SOMETHING_NEW");
});
