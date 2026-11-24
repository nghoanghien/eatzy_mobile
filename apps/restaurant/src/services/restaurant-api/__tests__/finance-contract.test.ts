import assert from "node:assert/strict";
import test from "node:test";
import {
  reportDays,
  validateCsvPeriod,
  decodeFullReport,
  decodeOrderReport,
  decodeMenuReport,
  decodeRevenueReport,
} from "../reports";
import {
  decodeWallet,
  decodeLedgerEntry,
  ledgerParams,
  walletFilters,
  ledgerDelta,
} from "../wallet";
import { reportFull, reportOrders, reportMenu } from "../../../mocks/reports";
import { createFixtures } from "../../../mocks/fixtures";
import { walletSeed } from "../../../mocks/wallet";
test("report periods use inclusive Vietnam calendar boundaries independently of host timezone", () => {
  const period = reportDays("2026-12-01", "2026-12-31");
  assert.deepEqual(period, {
    startDate: "2026-11-30T17:00:00.000Z",
    endDate: "2026-12-31T16:59:59.999Z",
  });
  assert.doesNotThrow(() => validateCsvPeriod(period));
  for (const [from, to] of [
    ["2026-02-30", "2026-03-01"],
    ["2026-12-03", "2026-12-01"],
  ])
    assert.throws(() => reportDays(from!, to!));
  assert.throws(() =>
    validateCsvPeriod(reportDays("2026-12-01", "2027-01-01")),
  );
});
test("report decoders retain required numeric metrics and unknown statuses instead of inventing data", () => {
  const orders = createFixtures().orders.slice(0, 5);
  const full = decodeFullReport(reportFull(orders, []));
  assert.equal(full.netRevenue, 28000);
  assert.equal(full.totalRevenue, 50000);
  assert.equal(full.averageRating, 0);
  assert.equal(decodeFullReport(reportFull([], [])).totalRevenue, 0);
  const rows = reportOrders(orders);
  rows[0]!.status = "FUTURE_STATE";
  assert.equal(decodeOrderReport(rows)[0]!.status, "FUTURE_STATE");
  const menu = reportMenu(orders, []);
  assert.equal(decodeMenuReport(menu).topSellingDishes[0]!.trendPercent, 0);
  assert.throws(() =>
    decodeOrderReport([{ ...rows[0], orderTime: "2026-12-01T00:00:00" }]),
  );
  assert.throws(() =>
    decodeRevenueReport([{ ...full.revenueChart[0], date: "2026-02-30" }]),
  );
});
test("wallet wire uses nested user identity and signed amounts", () => {
  const { wallet, entries } = walletSeed(101, 1, []);
  assert.equal(decodeWallet(wallet).balance, 116000);
  assert.equal(decodeLedgerEntry(entries[1]).wallet.user.name, "Chủ quán #101");
  assert.equal(decodeLedgerEntry(entries[1]).amount, -5000);
  assert.equal(ledgerDelta(entries[1]!), -5000);
  assert.equal(ledgerDelta({ amount: -50, transactionType: "REFUND" }), -50);
  assert.equal(ledgerDelta({ amount: -50, transactionType: "NEW_TYPE" }), -50);
  assert.equal(decodeWallet({ ...wallet, balance: -1 }).balance, -1);
  assert.throws(() => decodeWallet({ id: 1, balance: 0, user: { id: 101 } }));
});
test("ledger inputs bound paging/sort/search/ID before HTTP and separate text from DSL", () => {
  for (const params of [
    { page: 0 },
    { size: 101 },
    { sort: "wallet.user.name,asc" },
    { sort: "id,desc,extra" },
    { search: "a".repeat(101) },
    { transactionId: -1 },
  ])
    assert.throws(() => ledgerParams(params));
  assert.throws(() =>
    walletFilters({
      search: "",
      transactionId: "1.2",
      direction: "ALL",
      status: "",
    }),
  );
  const params = walletFilters({
    search: "100%_",
    transactionId: "7",
    direction: "OUT",
    status: "SUCCESS",
  });
  assert.equal(params.search, undefined);
  assert.equal(params.transactionId, undefined);
  assert.ok(params.filter?.includes("status:'SUCCESS'"));
  assert.ok(params.filter?.includes("description ~ '*100%_*'"));
  assert.ok(params.filter?.includes("id ~ '7'"));
  assert.throws(() => ledgerParams({ search: "O'Reilly" }));
});
