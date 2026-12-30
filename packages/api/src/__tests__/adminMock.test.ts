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
    assert.equal(call("/auth/password/change", "POST", {}), undefined);
  });
});

describe("the admins of the sample data", () => {
  const refused = (status: number) => (error: any) => error.response.status === status;
  const open = () => {
    const db = createAdminSeed(NOW);
    let id: number | undefined;
    const handle = createAdminMock(db, () => id);
    const call = (url: string, method = "GET", data?: object) => handle(`/api/v1${url}`, method, data) as any;
    const login = (email: string, password = "eatzy123") => {
      const { user } = call("/auth/login", "POST", { username: email, password }).data;
      id = user.id;
      return user;
    };
    return { db, call, login };
  };

  it("logs in with the areas of the account", () => {
    const { login } = open();
    assert.ok(login("superadmin@eatzy.vn").adminAreas.includes("ADMINS"));
    assert.deepEqual(login("finance.admin@eatzy.vn").adminAreas, ["FINANCE"]);
    assert.equal(login("driver@eatzy.vn").role.name, "ROLE_DRIVER");
    assert.throws(() => login("superadmin@eatzy.vn", "wrong-one"), refused(401));
    assert.throws(() => login("nobody@eatzy.vn"), refused(401));
    assert.throws(() => login("promo.admin@eatzy.vn"), refused(401), "locked");
  });

  it("turns down what is not theirs", () => {
    const { call, login } = open();
    login("finance.admin@eatzy.vn");
    assert.ok(call("/wallet-transactions").data.result.length > 0);
    for (const url of ["/users/admins", "/orders/dashboard", "/customer-profiles", "/vouchers"])
      assert.throws(() => call(url), refused(403), url);
    login("partner.admin@eatzy.vn");
    assert.ok(call("/driver-profiles").data.result.length > 0);
    assert.throws(() => call("/wallet-transactions"), refused(403));
  });

  it("lets a main admin create, change and lock another one, but not themselves", () => {
    const { db, call, login } = open();
    const own = login("superadmin@eatzy.vn");
    const add = (data: object) => call("/users/admins", "POST", { name: "New", password: "first-one", ...data }).data;
    assert.throws(() => add({ email: "new@example.test", isMain: false, areas: ["ADMINS"] }), refused(400));
    assert.throws(() => add({ email: db.users[0]!.email, isMain: true, areas: [] }), refused(400));
    const { id, areas, password } = add({ email: "New@example.test", isMain: false, areas: ["SETTINGS", "STORES"] });
    assert.deepEqual(areas, ["STORES", "SETTINGS"]);
    assert.equal(password, undefined);
    assert.throws(() => call(`/users/admins/${own.id}`, "PUT", { isActive: false }), refused(400));

    call(`/users/admins/${id}`, "PUT", { isMain: true });
    assert.ok(login("new@example.test", "first-one").adminAreas.includes("ADMINS"));
    call(`/users/admins/${own.id}`, "PUT", { isActive: false });
    assert.throws(() => login("superadmin@eatzy.vn"), refused(401));
  });
});

describe("food types", () => {
  it("adds, renames and deletes one, also in the stores", () => {
    const { call } = start();
    const before = call("/restaurant-types", "GET", undefined, { page: 0, size: 100 }).data.result;
    const added = call("/restaurant-types", "POST", { name: "Gà Rán", slug: "ga-ran" }).data;
    assert.throws(() => call("/restaurant-types", "POST", { name: "Gà rán", slug: "ga-ran" }), /already exists/);

    const store = call("/restaurants?size=1").data.result[0];
    const saved = call("/restaurants", "PUT", {
      id: store.id,
      restaurantTypes: [{ id: before[0].id }, { id: added.id }],
    });
    assert.deepEqual(saved.data.restaurantTypes, [
      { id: before[0].id, name: before[0].name },
      { id: added.id, name: "Gà Rán" },
    ]);
    assert.throws(() => call("/restaurants", "PUT", { id: store.id, restaurantTypes: [{ id: 999 }] }), /not found/);

    call("/restaurant-types", "PUT", { id: added.id, name: "Gà giòn" });
    assert.equal(call(`/restaurants/${store.id}`).data.restaurantTypes[1].name, "Gà giòn");
    call(`/restaurant-types/${added.id}`, "DELETE");
    assert.equal(call(`/restaurants/${store.id}`).data.restaurantTypes.length, 1);
    assert.equal(call("/restaurant-types", "GET", undefined, { size: 100 }).data.result.length, before.length);
  });
});

describe("bank transfers", () => {
  const list = (call: ReturnType<typeof start>["call"], status?: string) =>
    call("/payment/sepay/transfers", "GET", undefined, { status, page: 1, size: 50 }).data;
  it("settles one once, and only what is known goes to a wallet", () => {
    const { call } = start();
    const [known] = list(call, "NEEDS_REVIEW").items;
    const [unknown] = list(call, "UNMATCHED").items;
    const { total } = list(call, "NEEDS_REVIEW");
    const settle = (id: number, toWallet: boolean) =>
      call(`/payment/sepay/transfers/${id}/resolve`, "POST", { toWallet, note: "Done" }).data;
    assert.equal(settle(known.id, true).status, "RESOLVED");
    assert.equal(list(call, "NEEDS_REVIEW").total, total - 1);
    assert.throws(() => settle(known.id, true), /already settled/);
    assert.throws(() => settle(unknown.id, true), /no customer/);
    assert.equal(settle(unknown.id, false).note, "Done");
  });
});
