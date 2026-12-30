import assert from "node:assert/strict";
import { test } from "node:test";
import { createCustomerMock } from "../customerMock";
import { createDriverMock } from "../driverMock";
import { deliveredBetween, type LoadOrders } from "../order/delivered";

const NOW = Date.parse("2026-12-30T05:00:00Z");
const RANGE = { from: "2026-09-01", to: "2026-12-31" };

test("all pages of the delivered orders are read, each order once", async () => {
  const asked: number[] = [];
  const load: LoadOrders<{ id: number }> = async ({ page, size, filter }) => {
    asked.push(page);
    assert.equal(
      filter,
      "orderStatus:'DELIVERED' and createdAt>:'2026-08-31T17:00:00.000Z' and createdAt<:'2026-12-31T16:59:59.999Z'",
    );
    // The last one of each page has moved to the next one
    const from = (page - 1) * (size - 1);
    return { result: Array.from({ length: page === 7 ? 20 : size }, (_, i) => ({ id: from + i })), meta: { pages: 7 } };
  };
  const orders = await deliveredBetween(load, RANGE);
  assert.deepEqual(asked, [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(orders.length, 6 * 99 + 20);
});

test("a page that is missing is an error and not a smaller sum", async () => {
  await assert.rejects(
    deliveredBetween(
      async ({ page }) => (page === 2 ? undefined : { result: [{ id: page }], meta: { pages: 2 } }),
      RANGE,
    ),
  );
});

test("the samples of the customer and of the driver reach back four months", async () => {
  const mocks = [
    ["/api/v1/orders/my-customer", createCustomerMock(() => NOW)],
    ["/api/v1/orders/my-driver", createDriverMock(() => NOW)],
  ] as const;
  for (const [url, call] of mocks) {
    const orders = await deliveredBetween(
      async (params) => (call(url, "GET", undefined, params) as any).data as any,
      RANGE,
    );
    const months = new Set(orders.map((order: any) => order.createdAt.slice(0, 7)));
    assert.ok(months.size >= 4, `${url}: ${[...months]}`);
    assert.ok(orders.every((order: any) => order.orderStatus === "DELIVERED"));
  }
});
