import assert from "node:assert/strict";
import test from "node:test";
import { setupMenu, status } from "./menu.helpers";
import { reportDays } from "../reports";
import { walletSeed, pageLedger } from "../../../mocks/wallet";
import { ledgerDelta, walletFilters } from "../wallet";
import { createFixtures } from "../../../mocks/fixtures";
import { reportOrders, reportRevenue } from "../../../mocks/reports";
test("reports reconcile owner fixtures across full/revenue/orders/menu and settlement reads", async () => {
  const { api, server } = await setupMenu();
  const period = reportDays("2026-12-22", "2026-12-22");
  const full = await api.reports.full(period),
    orders = await api.reports.orders(period),
    revenue = await api.reports.revenue(period);
  assert.equal(full.totalOrders, 5);
  assert.equal(full.completedOrders, 1);
  assert.equal(full.cancelledOrders, 1);
  assert.equal(full.totalRevenue, 50000);
  assert.equal(full.netRevenue, 28000);
  assert.equal(full.totalReviews, 1);
  assert.deepEqual(
    orders.map((row) => row.id),
    ["1005", "1004", "1003", "1002", "1001"],
  );
  assert.equal(revenue[0]!.foodRevenue, 35000);
  assert.equal(revenue[0]!.netRevenue, 28000);
  assert.equal((await api.reports.menu()).topSellingDishes[0]!.totalOrdered, 1);
  server.settleOrder(1004, 28000, 7000);
  assert.equal((await api.reports.full(period)).netRevenue, 28000);
  assert.equal((await api.wallet.mine()).balance, 144000);
  assert.equal(
    (await api.reports.orders(reportDays("2026-12-23", "2026-12-23"))).length,
    0,
  );
});
test("wallet pages advance from one without double counting, literal search and ID are OR inside filter/owner", async () => {
  const { api, session } = await setupMenu();
  assert.equal((await api.wallet.mine()).balance, 144000);
  const first = await api.wallet.transactions(),
    second = await api.wallet.transactions({ page: first.meta.page + 1 });
  assert.equal(first.meta.total, 27);
  assert.equal(second.result.length, 7);
  assert.equal(
    new Set([...first.result, ...second.result].map((row) => row.id)).size,
    27,
  );
  assert.equal(first.result[0]!.id, 9001004);
  const found = await api.wallet.transactions({ search: "100%_" });
  assert.equal(found.result.length, 1);
  assert.equal(found.result[0]!.amount, -5000);
  const combined = await api.wallet.transactions({
    search: "100%_",
    transactionId: 1010001,
    filter: "status:'SUCCESS'",
  });
  assert.equal(combined.result.length, 2);
  const filtered = await api.wallet.transactions(
    walletFilters({
      search: "100%_",
      transactionId: "1010001",
      direction: "OUT",
      status: "SUCCESS",
    }),
  );
  assert.deepEqual(
    filtered.result.map((row) => row.id),
    [1010002],
  );
  await session.login({
    username: "restaurant.b@example.test",
    password: "eatzy123",
  });
  assert.deepEqual(await api.wallet.mine(), {
    id: 1020,
    user: {
      id: 102,
      email: "restaurant.b@example.test",
      name: "Chủ quán #102",
    },
    balance: 28000,
  });
  assert.equal(
    (await api.wallet.transactions({ transactionId: 1010001, search: "sample" }))
      .meta.total,
    0,
  );
  assert.ok(
    (await api.reports.orders(reportDays("2026-12-22", "2026-12-22"))).every(
      (row) => row.id.startsWith("2"),
    ),
  );
});
test("wallet seed balances equal the complete successful ledger, never the first page", () => {
  // Exercise settled earnings explicitly; the historical app fixture intentionally has
  // DELIVERED-but-PENDING payments beyond the first five orders.
  const orders = createFixtures(125).orders.map((order) =>
    order.orderStatus === "DELIVERED"
      ? { ...order, paymentStatus: "PAID" }
      : order,
  );
  for (const [owner, userId, balance] of [
    [1, 101, 816000],
    [2, 102, 700000],
  ]) {
    const seed = walletSeed(userId!, owner!, orders);
    assert.equal(seed.wallet.balance, balance);
    let running = 0;
    for (const entry of seed.entries) {
      if (entry.status === "SUCCESS") running += ledgerDelta(entry) ?? 0;
      assert.equal(entry.balanceAfter, running);
    }
    assert.equal(running, seed.wallet.balance);
    assert.notEqual(
      pageLedger(seed.entries, { page: "1", size: "1" }).result[0]!.amount,
      running,
    );
  }
});
test("bad ledger DSL/sorts reject with 400; missing APIs never succeed and epoch replacement cancels old report", async () => {
  const { api, server, session } = await setupMenu();
  for (const filter of [
    "wallet.user.id:'102'",
    "(status:'SUCCESS'",
    "status:'SUCCESS' or",
    "unknown:'x'",
  ])
    await assert.rejects(api.wallet.transactions({ filter }), status(400));
  await assert.rejects(
    api.wallet.transactions({ sort: "wallet.user.name,asc" }),
    status(400),
  );
  await assert.rejects(
    session.request({
      method: "POST",
      path: "/api/v1/wallets/deposit",
      body: {},
      decode: (value) => value,
    }),
    status(404),
  );
  server.enqueueFault({
    method: "GET",
    path: "/api/v1/restaurants/reports/orders",
    latencyMs: 100,
  });
  const response = assert.rejects(
    api.reports.orders(reportDays("2026-12-22", "2026-12-22")),
  );
  await session.login({
    username: "restaurant.b@example.test",
    password: "eatzy123",
  });
  await response;
  server.enqueueFault({
    method: "GET",
    path: "/api/v1/wallets/my-wallet",
    status: 503,
  });
  await assert.rejects(api.wallet.mine(), status(503));
});
test("report grouping uses creation time in Vietnam and preserves negative/zero raw values", () => {
  const sample = createFixtures().orders[3]!;
  const rows = [
    {
      ...sample,
      id: 1,
      createdAt: "2026-12-21T16:59:59.999Z",
      subtotal: 0,
      totalAmount: 0,
      restaurantNetEarning: 0,
    },
    {
      ...sample,
      id: 2,
      createdAt: "2026-12-21T17:00:00.000Z",
      subtotal: 100,
      totalAmount: -5,
      restaurantNetEarning: -10,
    },
  ];
  assert.deepEqual(
    reportRevenue(rows).map((row) => [row.date, row.netRevenue]),
    [
      ["2026-12-21", 0],
      ["2026-12-22", -10],
    ],
  );
  assert.equal(reportOrders(rows)[0]!.totalAmount, -5);
});

test("wallet responses from another owner are rejected before entering query caches", async () => {
  const { api, server } = await setupMenu();
  const other = walletSeed(102, 2, []);
  server.enqueueFault({
    method: "GET",
    path: "/api/v1/wallets/my-wallet",
    response: server.reply(200, other.wallet),
  });
  await assert.rejects(
    api.wallet.mine(),
    (error) => error instanceof Error && error.message.includes("unexpected answer"),
  );
  const page = pageLedger(walletSeed(102, 1, []).entries, {});
  server.enqueueFault({
    method: "GET",
    path: "/api/v1/wallet-transactions/my-transactions",
    response: server.reply(200, page),
  });
  await assert.rejects(
    api.wallet.transactions(),
    (error) => error instanceof Error && error.message.includes("unexpected answer"),
  );
});

test("ledger sorts signed raw amounts and instants, keeping IDs stable on timestamp ties", () => {
  const entries = walletSeed(101, 1, []).entries;
  assert.equal(
    pageLedger(entries, { sort: "amount,asc" }).result[0]!.amount,
    -900000,
  );
  assert.equal(
    pageLedger(entries, { sort: "amount,desc" }).result[0]!.amount,
    100000,
  );
  const earlier = { ...entries[0]!, createdAt: "2026-12-01T08:00:00+07:00" };
  const later = { ...entries[1]!, createdAt: "2026-12-01T02:00:00Z" };
  assert.equal(
    pageLedger([earlier, later], { sort: "createdAt,desc" }).result[0]!.id,
    later.id,
  );
});
