import assert from "node:assert/strict";
import test from "node:test";
import { QueryClient } from "@tanstack/react-query";
import { RestaurantMockServer } from "../../../mocks/server";
import { createMockTransport } from "../../../mocks/transport";
import { bindSessionCache } from "../../../features/auth/utils/session-cache";
import { createMenuWriteGate } from "../../../features/menu/writeGate";
import { draftFromStore, storeDraftPatch } from "../../../features/store/draft";
import {
  historyFilter,
  emptyHistoryFilters,
} from "../../../features/history/history";
import { prepareOrderCsv } from "../../../features/reports/csv";
import { orderMetrics } from "../../../features/reports/orderMetrics";
import { createRestaurantApi } from "../api";
import { RestaurantSession } from "../session";
import { RestaurantApiError } from "../errors";
import { reportDays } from "../reports";
import { ledgerDelta } from "../wallet";
const A = { username: "restaurant.a@example.test", password: "eatzy123" };
const B = { ...A, username: "restaurant.b@example.test" };
const status = (value: number) => (error: unknown) =>
  error instanceof RestaurantApiError && error.status === value;
function setup() {
  const server = new RestaurantMockServer(() =>
    Date.parse("2026-12-26T04:00:00Z"),
  );
  const session = new RestaurantSession(createMockTransport(server));
  return { server, session, api: createRestaurantApi(session) };
}

test("acceptance: kitchen → delivered settlement → history/reports/CSV/ledger agree across owner switch", async () => {
  const { server, session, api } = setup();
  await session.login(A);
  const base = await api.restaurant.getMine();
  assert.equal(base.id, 1);
  await api.restaurant.setOpen(false);
  await api.orders.accept(1001);
  assert.equal((await api.orders.detail(1001)).orderStatus, "PREPARING");
  assert.equal((await api.restaurant.getMine()).status, "CLOSED");
  await api.restaurant.setOpen(true);
  server.driverScenario(1001, "offer");
  server.driverScenario(1001, "accept");
  await api.orders.ready(1001);
  for (const action of ["pickup", "arrive", "deliver"] as const)
    server.driverScenario(1001, action);
  server.settleOrder(1001, 28000, 7000);
  server.settleOrder(1004, 28000, 7000);
  const filter = historyFilter({
    ...emptyHistoryFilters(),
    from: "2026-12-22",
    to: "2026-12-22",
    status: "DELIVERED",
    paymentStatus: "PAID",
  });
  const history = await api.orders.list({ filter });
  assert.deepEqual(
    history.result.map((row) => row.id),
    [1004, 1001],
  );
  const period = reportDays("2026-12-22", "2026-12-22");
  const [full, orders, revenue, wallet] = await Promise.all([
    api.reports.full(period),
    api.reports.orders(period),
    api.reports.revenue(period),
    api.wallet.mine(),
  ]);
  assert.equal(
    orders.find((order) => order.id === "1001")?.deliveredTime,
    "2026-12-26T04:00:00.000Z",
  );
  assert.equal(full.totalRevenue, 100000);
  assert.equal(full.netRevenue, 56000);
  assert.equal(orderMetrics(orders).gmv, full.totalRevenue);
  assert.equal(
    revenue.reduce((sum, row) => sum + row.netRevenue!, 0),
    full.netRevenue,
  );
  assert.equal(wallet.balance, 172000);
  let page = await api.wallet.transactions({ size: 7 }),
    entries = [...page.result];
  while (page.meta.page < page.meta.pages) {
    page = await api.wallet.transactions({ size: 7, page: page.meta.page + 1 });
    entries.push(...page.result);
  }
  assert.equal(new Set(entries.map((row) => row.id)).size, 28);
  assert.equal(
    entries
      .filter((row) => row.status === "SUCCESS")
      .reduce((sum, row) => sum + ledgerDelta(row)!, 0),
    wallet.balance,
  );
  const csv = await prepareOrderCsv(
    period,
    api.reports.orders,
    () => session.getSnapshot().user?.id === 101,
  );
  assert.equal(csv.split("\r\n").length, orders.length + 2);
  assert.ok(csv.includes('"DELIVERED"'));
  const review = (await api.reviews.byRestaurant(1)).result[0]!;
  await api.reviews.reply(review.id, "Cảm ơn & hẹn gặp lại!");
  assert.equal(
    (await api.reviews.detail(review.id)).reply,
    "Cảm ơn & hẹn gặp lại!",
  );
  const inbox = await api.notifications.list();
  assert.ok(inbox.items.length > 0);
  await api.notifications.markAllRead();
  assert.ok(
    (await api.notifications.list()).items.every(
      (item) => item.readAt !== null,
    ),
  );
  await session.logout();
  await session.login(B);
  assert.equal((await api.restaurant.getMine()).name, "Bếp Mẫu B");
  assert.equal((await api.wallet.mine()).balance, 28000);
  assert.equal((await api.wallet.transactions()).meta.total, 1);
  assert.equal((await api.reports.full(period)).totalRevenue, 50000);
  await assert.rejects(api.orders.detail(1001), status(403));
  await assert.rejects(api.reviews.detail(review.id), status(403));
});

test("acceptance: menu options, store partial draft and reports share state without changing server-owned fields", async () => {
  const { session, api } = setup();
  await session.login(A);
  const category = await api.menu.createCategory(1, {
    name: "Món nghiệm thu",
    displayOrder: 0,
  });
  const dish = await api.menu.createDish({
    name: "Món mới",
    description: "",
    price: 0,
    imageUrl: "",
    availabilityQuantity: 0,
    restaurant: { id: 1 },
    category: { id: category.id },
    menuOptionGroups: [
      {
        id: null,
        groupName: "Tùy chọn",
        minChoices: 0,
        maxChoices: 1,
        menuOptions: [
          {
            id: null,
            name: "Không thêm",
            priceAdjustment: 0,
            isAvailable: false,
          },
        ],
      },
    ],
  });
  const persisted = await api.menu.updateDish({
    id: dish.id,
    restaurantId: 1,
    availabilityQuantity: 3,
  });
  assert.equal(
    (await api.menu.mine()).dishes
      .flatMap((category) => category.dishes)
      .find((item) => item.id === persisted.id)?.menuOptionGroups?.[0]
      ?.menuOptions[0]?.available,
    false,
  );
  assert.equal((await api.reports.menu()).totalDishes, 3);
  await assert.rejects(api.menu.deleteCategory(category.id), status(409));
  const before = await api.restaurant.getMine(),
    draft = draftFromStore(before);
  draft.description = "Quán đã kiểm tra";
  draft.latitude = "0";
  draft.longitude = "0";
  const patch = storeDraftPatch(before, draft);
  assert.deepEqual(Object.keys(patch).sort(), [
    "description",
    "latitude",
    "longitude",
  ]);
  await api.restaurant.updateMine(patch);
  const saved = await api.restaurant.getMine();
  assert.equal(saved.description, draft.description);
  assert.equal(saved.latitude, 0);
  for (const key of [
    "id",
    "owner",
    "commissionRate",
    "schedule",
    "status",
  ] as const)
    assert.deepEqual(saved[key], before[key]);
  await api.menu.deleteDish(dish.id);
  await api.menu.deleteCategory(category.id);
  assert.equal((await api.reports.menu()).totalDishes, 2);
  await session.login(B);
  assert.equal((await api.restaurant.getMine()).description, undefined);
  assert.equal((await api.reports.menu()).totalDishes, 2);
});

test("acceptance: pending reads and CSV cannot repopulate private cache after refresh failure/account replacement", async () => {
  const { session, api, server } = setup();
  await session.login(A);
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const unbind = bindSessionCache(session, client);
  try {
    const epoch = session.getSnapshot().epoch,
      key = ["auth-restaurant", epoch, 101, "wallet"];
    await client.fetchQuery({
      queryKey: key,
      queryFn: () => api.wallet.mine(),
      meta: { persist: false },
    });
    server.enqueueFault({
      method: "GET",
      path: "/api/v1/restaurants/reports/orders",
      latencyMs: 100,
    });
    const csv = assert.rejects(
      prepareOrderCsv(
        reportDays("2026-12-22", "2026-12-22"),
        api.reports.orders,
        () => session.getSnapshot().epoch === epoch,
      ),
    );
    server.revoke(101);
    await assert.rejects(api.wallet.mine(), status(401));
    await csv;
    assert.equal(session.getSnapshot().status, "anonymous");
    assert.equal(client.getQueryCache().getAll().length, 0);
    await session.login(B);
    const bKey = [
      "auth-restaurant",
      session.getSnapshot().epoch,
      102,
      "wallet",
    ];
    const bWallet = await client.fetchQuery({
      queryKey: bKey,
      queryFn: () => api.wallet.mine(),
      meta: { persist: false },
    });
    assert.equal(bWallet.user.id, 102);
    assert.equal(client.getQueryData(key), undefined);
    await assert.rejects(
      prepareOrderCsv(
        reportDays("2026-12-22", "2026-12-22"),
        api.reports.orders,
        () => session.getSnapshot().epoch === epoch,
      ),
    );
    assert.equal(client.getQueryData(bKey), bWallet);
  } finally {
    unbind();
    client.clear();
  }
});

test("acceptance: offline writes are not queued; timeout-after-commit reconciles once; fixture reset is isolated", async () => {
  const first = setup(),
    independent = setup();
  await first.session.login(A);
  await independent.session.login(A);
  let online = false;
  const epoch = first.session.getSnapshot().epoch;
  const gate = createMenuWriteGate(
    () => first.session.getSnapshot().epoch === epoch,
    () => online,
  );
  const run = () =>
    gate(
      () => first.api.restaurant.updateMine({ name: "Lưu một lần" }),
      () => first.api.restaurant.getMine(),
    );
  await assert.rejects(run());
  online = true;
  assert.equal((await first.api.restaurant.getMine()).name, "Bếp Mẫu A");
  first.server.enqueueFault({
    method: "PUT",
    path: "/api/v1/restaurants/my-restaurant",
    timeoutAfterCommit: true,
  });
  await assert.rejects(
    run(),
    (error) =>
      error instanceof RestaurantApiError && error.code === "ETIMEDOUT",
  );
  assert.equal((await first.api.restaurant.getMine()).name, "Lưu một lần");
  assert.equal(
    first.server.calls.filter((call) => call.method === "PUT").length,
    1,
  );
  assert.equal((await independent.api.restaurant.getMine()).name, "Bếp Mẫu A");
  first.server.reset({ emptyOrders: true });
  await assert.rejects(first.api.orders.list(), status(401));
  await first.session.login(A);
  assert.equal((await first.api.orders.list()).meta.total, 0);
  assert.equal(
    (await first.api.reports.full(reportDays("2026-12-01", "2026-12-31")))
      .totalOrders,
    0,
  );
  assert.equal((await independent.api.orders.list()).meta.total, 5);
});
