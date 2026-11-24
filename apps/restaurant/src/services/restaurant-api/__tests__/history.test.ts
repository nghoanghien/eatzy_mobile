import assert from "node:assert/strict";
import test from "node:test";
import {
  emptyHistoryFilters,
  historyFilter,
  vietnamDateTime,
  vietnamDay,
} from "../../../features/history/history";
import { createFixtures } from "../../../mocks/fixtures";
import { mapOrderResponseToRestaurantOrder } from "../../../features/orders/utils/order.mappers";
import { setupMenu, status } from "./menu.helpers";
test("history Vietnamese day boundaries are inclusive UTC+7 regardless of device timezone", () => {
  assert.equal(vietnamDay("2026-12-25"), "2026-12-24T17:00:00.000Z");
  assert.equal(vietnamDay("2026-12-25", true), "2026-12-25T16:59:59.999Z");
  assert.equal(vietnamDateTime("2026-12-24T17:00:00Z"), "00:00 25/12/2026");
  assert.throws(() => vietnamDay("2026-02-29"));
  assert.throws(() => vietnamDay("2026-13-01"));
  assert.doesNotThrow(() => vietnamDay("2024-02-29"));
  assert.throws(() =>
    historyFilter({
      ...emptyHistoryFilters(),
      from: "2026-12-26",
      to: "2026-12-25",
    }),
  );
});
test("history builds only verified filter DSL and rejects injection/unknown values", () => {
  assert.equal(historyFilter(emptyHistoryFilters()), undefined);
  assert.equal(
    historyFilter({
      ...emptyHistoryFilters(),
      status: "REJECTED",
      payment: "VNPAY",
    }),
    "orderStatus:'REJECTED' and (paymentMethod:'VNPAY' or paymentMethod:'vnpay')",
  );
  assert.throws(() =>
    historyFilter({ ...emptyHistoryFilters(), payment: "COD' or id:2" }),
  );
});
test("history mapping preserves wire status and server settlement zero/null without recomputing", () => {
  const order = createFixtures().orders[3]!;
  const result = mapOrderResponseToRestaurantOrder({
    ...order,
    orderStatus: "REJECTED",
    restaurantCommissionAmount: 0,
    restaurantNetEarning: undefined,
  });
  assert.equal(result.rawOrderStatus, "REJECTED");
  assert.equal(result.restaurantCommissionAmount, 0);
  assert.equal(result.restaurantNetEarning, null);
});

test("history server filters before paging, preserves owner and handles inclusive midnight edges", async () => {
  const { api, server, session } = await setupMenu();
  server.reset({ orderCountPerRestaurant: 125 });
  await session.login({
    username: "restaurant.a@example.test",
    password: "eatzy123",
  });
  const filter = historyFilter({
    ...emptyHistoryFilters(),
    from: "2026-12-23",
    to: "2026-12-23",
    payment: "VNPAY",
  });
  const page = await api.orders.list({ filter, size: 2 });
  assert.ok(page.meta.total > 2);
  assert.equal(page.result.length, 2);
  for (const order of page.result) {
    assert.equal(order.restaurant.id, 1);
    assert.equal(order.paymentMethod, "VNPAY");
    assert.ok(
      order.createdAt >= vietnamDay("2026-12-23") &&
        order.createdAt <= vietnamDay("2026-12-23", true),
    );
  }
  const final = await api.orders.list({
    filter,
    size: 2,
    page: page.meta.pages,
  });
  assert.ok(final.result.length > 0 && final.result.length <= 2);
  assert.equal(
    (await api.orders.list({ filter, size: 2, page: page.meta.pages + 1 }))
      .result.length,
    0,
  );
  const bothEdges = await api.orders.list({
    filter:
      "createdAt>:'2026-12-22T17:00:00.000Z' and createdAt<:'2026-12-22T17:00:00.000Z'",
  });
  assert.equal(bothEdges.result.length, 1);
  await assert.rejects(
    api.orders.list({ filter: "restaurant.id:2" }),
    status(400),
  );
  await assert.rejects(
    api.orders.list({ filter: "orderStatus:'PENDING' or paymentMethod:'COD'" }),
    status(400),
  );
  server.settleOrder(1004, 0, null);
  assert.equal((await api.orders.detail(1004)).restaurantNetEarning, 0);
  assert.equal(
    (await api.orders.detail(1004)).restaurantCommissionAmount,
    undefined,
  );
});
