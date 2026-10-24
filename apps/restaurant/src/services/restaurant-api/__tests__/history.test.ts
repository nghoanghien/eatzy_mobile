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
    restaurantNetEarning: null,
  });
  assert.equal(result.rawOrderStatus, "REJECTED");
  assert.equal(result.restaurantCommissionAmount, 0);
  assert.equal(result.restaurantNetEarning, null);
});
