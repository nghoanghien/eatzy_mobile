import assert from "node:assert/strict";
import { test } from "node:test";
import { FILLED_IN_APPS, OTHER_APPS, bankLink } from "../banks";

const transfer = {
  bankCode: "MB",
  bankName: "MB Bank",
  accountNumber: "0123456789",
  accountName: "NGUYEN VAN A",
  content: "SEVQR EATZY23456789AB",
  qrUrl: "https://vietqr.app/img",
};

test("the link carries everything that is to be filled in", () => {
  const link = new URL(bankLink(FILLED_IN_APPS[0]!, transfer, 85_000, "eatzy-customer://home?order=7"));
  assert.equal(link.origin + link.pathname, "https://dl.vietqr.io/pay");
  assert.deepEqual(Object.fromEntries(link.searchParams), {
    app: "mb",
    ba: "0123456789@mb",
    am: "85000",
    tn: "SEVQR EATZY23456789AB",
    bn: "NGUYEN VAN A",
    url: "eatzy-customer://home?order=7",
  });
});

test("each bank is there once, and the ones that fill in the transfer are marked", () => {
  const ids = [...FILLED_IN_APPS, ...OTHER_APPS].map(({ id }) => id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(FILLED_IN_APPS.every(({ isFilledIn }) => isFilledIn));
  assert.ok(OTHER_APPS.every(({ isFilledIn }) => !isFilledIn));
});
