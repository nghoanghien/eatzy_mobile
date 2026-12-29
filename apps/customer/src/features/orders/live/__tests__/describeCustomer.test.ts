import assert from "node:assert/strict";
import { test } from "node:test";
import { describeCustomer } from "../describeCustomer";

const order = (id: number, orderStatus: string, more = {}) => ({
  id,
  orderStatus,
  totalAmount: 85_000,
  orderItems: [{ quantity: 2 }, { quantity: 1 }] as never,
  restaurant: { name: "Phở Hà Nội" },
  ...more,
});

test("no orders, no card", () => assert.deepEqual(describeCustomer(null, []), { card: null, news: [] }));

test("a new order is on the card but is no news to who placed it", () => {
  const { card, news } = describeCustomer([], [order(7, "PENDING")]);
  assert.equal(card?.status, "Đang chờ quán xác nhận");
  assert.equal(card?.detail, "Đơn #7 · 3 món · 85.000đ");
  assert.equal(card?.url, "eatzy-customer://home?order=7");
  assert.deepEqual(news, []);
});

test("a transfer that arrived is news, one that is awaited is on the card", () => {
  const unpaid = order(7, "PENDING", { paymentMethod: "SEPAY", workflowStatus: "WAITING_PAYMENT" });
  assert.equal(describeCustomer([], [unpaid]).card?.status, "Đang chờ bạn chuyển khoản");
  const { news } = describeCustomer([unpaid], [{ ...unpaid, workflowStatus: "ACTIVE" }]);
  assert.deepEqual(
    news.map(({ title }) => title),
    ["Đã nhận thanh toán"],
  );
});

test("every step after that is told once", () => {
  const steps = ["PENDING", "PREPARING", "DRIVER_ASSIGNED", "READY", "PICKED_UP", "ARRIVED", "DELIVERED"];
  const titles = steps
    .slice(1)
    .map((step, i) => describeCustomer([order(7, steps[i]!)], [order(7, step, { driver: { name: "An" } })]).news);
  assert.ok(titles.every((news) => news.length === 1 && news[0]!.title && !news[0]!.body.includes("undefined")));
  assert.deepEqual(describeCustomer([order(7, "READY")], [order(7, "READY")]).news, []);
});

test("the order that arrives first has the card", () => {
  const { card } = describeCustomer(null, [order(9, "PENDING"), order(7, "PICKED_UP"), order(8, "PREPARING")]);
  assert.match(card!.url, /order=7$/);
  assert.match(card!.detail, /và 2 đơn khác$/);
});

test("the end is shown unless another order is on its way", () => {
  assert.equal(describeCustomer(null, [order(7, "DELIVERED")]).card?.status, "Đã giao thành công");
  assert.match(describeCustomer(null, [order(7, "DELIVERED"), order(8, "PENDING")]).card!.url, /order=8$/);
});

test("a cancelled order says why", () => {
  const { news, card } = describeCustomer(
    [order(7, "PENDING")],
    [order(7, "CANCELLED", { cancellationReason: "Hết món" })],
  );
  assert.equal(news[0]?.body, "Phở Hà Nội: Hết món");
  assert.equal(card?.tint, "#F87171");
});

test("what stands beside the camera is short", () => {
  for (const status of [
    "PENDING",
    "PREPARING",
    "DRIVER_ASSIGNED",
    "READY",
    "PICKED_UP",
    "ARRIVED",
    "DELIVERED",
    "CANCELLED",
  ])
    assert.ok(describeCustomer(null, [order(7, status)]).card!.short.length <= 9);
});
