import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { compareBy, compileFilter, createAdminSeed } from "@repo/mock";
import { adminDashboard, createAdminMock } from "../adminMock";

const NOW = Date.UTC(2026, 11, 26, 9);
const start = () => {
  const db = createAdminSeed(NOW);
  const handle = createAdminMock(db);
  return {
    db,
    call: (url: string, method = "GET", data?: object, params?: object) =>
      handle(`/api/v1${url}`, method, data, params) as any,
  };
};

describe("filter language", () => {
  const row = {
    name: "Phở Hà Nội",
    price: 40,
    owner: { isActive: false },
    status: "OPEN",
    national_id_status: "APPROVED",
    restaurant: { name: "Bún chả" },
  };
  const cases: [string, boolean][] = [
    ["", true],
    ["name ~ 'pho'", true],
    ["name ~~ '*hà n*'", true],
    ["name ~ '%xyz%'", false],
    ["owner.isActive:false", true],
    ["status in ['CLOSED','OPEN']", true],
    ["status:'CLOSED' or owner.isActive:false", true],
    ["(status:'CLOSED' or price >= 40) and name ~ 'noi'", true],
    ["price < 40", false],
    // The names of the server's columns, not of its answers
    ["nationalIdStatus:'APPROVED'", true],
    ["restaurantNameSnapshot ~~ 'BÚN'", true],
    ["missing.path ~ 'x'", false],
  ];
  for (const [filter, expected] of cases) {
    it(filter || "(empty)", () => assert.equal(compileFilter(filter)(row), expected));
  }

  it("reads quotes inside a text", () =>
    assert.equal(compileFilter("name ~ 'L\\'amour'")({ name: "Quán L'Amour" }), true));
  it("refuses what it does not know", () => {
    assert.throws(() => compileFilter("name ~"), SyntaxError);
    // The server refuses it too
    assert.throws(() => compileFilter("status == 'OPEN'"), SyntaxError);
  });
  it("sorts by a path, missing values last", () => {
    const rows = [{ a: { b: 2 } }, { a: {} }, { a: { b: 10 } }];
    assert.deepEqual([...rows].sort(compareBy("a.b,desc")), [rows[2], rows[0], rows[1]]);
  });
});

describe("admin mock", () => {
  it("sorts by time", () => {
    const times = ["2026-12-02T09:00:00.000Z", "2026-12-24T01:00:00.000Z", "2026-12-02T10:00:00.000Z"];
    const rows = times.map((at) => ({ at }));
    assert.deepEqual([...rows].sort(compareBy("at,desc")), [rows[1], rows[2], rows[0]]);
    assert.deepEqual([...rows].sort(compareBy("at,asc")), [rows[0], rows[2], rows[1]]);
  });
  it("pages through a filtered list", () => {
    const { db, call } = start();
    const filter = "status in ['OPEN']";
    const open = db.restaurants.filter((r) => r.status === "OPEN").length;
    const first = call("/restaurants", "GET", undefined, { page: 1, size: 5, filter }).data;
    assert.deepEqual(first.meta, { page: 1, pageSize: 5, pages: Math.ceil(open / 5), total: open });
    const second = call("/restaurants", "GET", undefined, { page: 2, size: 5, filter }).data;
    assert.equal(new Set([...first.result, ...second.result].map((r: any) => r.id)).size, 10);
  });

  it("reads the query of the address", () => {
    const { call } = start();
    const query = new URLSearchParams({ page: "1", size: "3", sort: "id,desc", filter: "name ~ 'phở' or id > 0" });
    const { meta, result } = call(`/restaurants?${query}`).data;
    assert.equal(meta.pageSize, 3);
    assert.deepEqual(
      result.map((r: any) => r.id),
      result.map((r: any) => r.id).sort((a: number, b: number) => b - a),
    );
    const found = call(`/restaurants?filter=${encodeURIComponent("name ~ 'phở'")}`).data.result;
    assert.ok(found.length > 0 && found.every((r: any) => /phở/i.test(r.name)));
  });

  it("shows a locked account in the profile that belongs to it", () => {
    const { db, call } = start();
    const store = db.restaurants[0]!;
    call(`/users/${store.owner!.id}/active`, "PUT", null, { isActive: false });
    const locked = call("/restaurants", "GET", undefined, { size: 100, filter: `ownerId in [${store.ownerId}]` }).data
      .result;
    assert.deepEqual(
      locked.map((r: any) => [r.id, r.owner]),
      [[store.id, undefined]],
    );
    const accounts = call("/users", "GET", undefined, {
      size: 100,
      filter: "isActive:false and role.name ~~ 'RESTAURANT'",
    });
    assert.ok(accounts.data.result.some((r: any) => r.id === store.ownerId));
  });

  it("puts new documents of an approved driver in the queue", () => {
    const { db, call } = start();
    const driver = db.drivers.find((d) => d.kycEligible && !d.kycRevisionState!.pendingRevision)!;
    const plate = driver.vehicle_license_plate;
    const saved = call("/driver-profiles", "PUT", {
      id: driver.id,
      vehicle_license_plate: "59Z9-999.99",
      codLimit: 1,
    }).data;
    assert.equal(saved.codLimit, 1);
    assert.equal(saved.vehicle_license_plate, plate);
    const pending = call("/driver-kyc-revisions/pending", "GET", undefined, { size: 100 }).data.result;
    const revision = pending.find((r: any) => r.driverProfileId === driver.id);
    assert.equal(revision.documents.vehicle_license_plate, "59Z9-999.99");

    const url = `/driver-profiles/${driver.id}/kyc-revisions/${revision.id}/review`;
    assert.throws(
      () => call(url, "POST", { decision: "APPROVE", expectedVersion: revision.lockVersion + 1 }),
      (error: any) => error.response.status === 409,
    );
    assert.throws(() => call(url, "POST", { decision: "REJECT", expectedVersion: revision.lockVersion, reason: " " }));
    const reviewed = call(url, "POST", { decision: "APPROVE", expectedVersion: revision.lockVersion }).data;
    assert.equal(reviewed.vehicle_license_plate, "59Z9-999.99");
    assert.equal(reviewed.kycRevisionState.pendingRevision, null);
  });

  it("adds the difference to a voucher and keeps a deleted one", () => {
    const { db, call } = start();
    const { id, totalQuantity, remainingQuantity } = db.vouchers[0]!;
    const saved = call("/vouchers", "PUT", { id, totalQuantity: -50, restaurantIds: [101] }).data;
    assert.equal(saved.totalQuantity, totalQuantity - 50);
    assert.equal(saved.remainingQuantity, remainingQuantity - 50);
    assert.equal(saved.applyToAll, false);
    call(`/vouchers/${id}`, "DELETE");
    assert.equal(call(`/vouchers/${id}`).data.active, false);
  });

  it("keeps the ledger in order and searchable", () => {
    const { db, call } = start();
    const last = new Map<number, number>();
    for (const row of db.transactions) {
      const before = last.get(row.wallet.user.id);
      if (before !== undefined) assert.equal(row.balanceAfter, row.status === "SUCCESS" ? before + row.amount : before);
      last.set(row.wallet.user.id, row.balanceAfter);
    }
    const found = call("/wallet-transactions", "GET", undefined, { search: "tx-000007" }).data.result;
    assert.deepEqual(
      found.map((row: any) => row.id),
      [7],
    );
    assert.ok(db.transactions.length <= 500, "all of it fits in one export");
  });

  it("adds up the dashboard from the orders", () => {
    const { db } = start();
    const { stats, revenueChartData, orderTrendData, timezone } = adminDashboard(db, NOW);
    assert.equal(timezone, "Asia/Ho_Chi_Minh");
    assert.equal(revenueChartData.length, 30);
    assert.equal(orderTrendData.length, 7);
    assert.equal(orderTrendData[6]!.value, stats.todayOrders);
    assert.ok(stats.todayOrders > 0 && stats.activeOrders === 14 && stats.completedOrders < stats.totalOrders);
    assert.ok(db.orders.every((order) => Date.parse(order.createdAt) <= NOW));
  });

  it("leaves everything else to the common mock", () => {
    const { call } = start();
    assert.equal(call("/auth/login", "POST", {}), undefined);
  });
});
