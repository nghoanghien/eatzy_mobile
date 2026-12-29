import assert from "node:assert/strict";
import { test } from "node:test";
import type { OrderResponse } from "@repo/types";
import { describeDriver, type DriverState } from "../describeDriver";

const order = (id: number, orderStatus: string, more: Partial<OrderResponse> = {}) =>
  ({
    id,
    orderStatus,
    assignedAt: null,
    deliveryFee: 20_000,
    distance: 2.14,
    deliveryAddress: "12 Nguyễn Trãi",
    customer: { id: 1, name: "Lan" },
    restaurant: { id: 2, name: "Phở Hà Nội", address: "1 Lê Lợi" },
    ...more,
  }) as OrderResponse;
const offer = (id: number) =>
  order(id, "PREPARING", { assignedAt: "2026-12-27T10:00:00Z", driverOfferExpiresAt: "2026-12-27T10:00:30Z" });
const state = (orders: OrderResponse[], more: Partial<DriverState> = {}): DriverState => ({
  isOnline: true,
  orders,
  commissionRate: 20,
  ...more,
});

test("offline there is no card", () => assert.equal(describeDriver(null, state([], { isOnline: false })).card, null));

test("online the card waits for orders", () => {
  const { card, news } = describeDriver(null, state([]));
  assert.equal(card?.status, "You are online");
  assert.deepEqual(news, []);
});

test("an offer counts down and is told once", () => {
  const { card, news } = describeDriver(state([]), state([offer(5)]));
  assert.equal(card?.endsAt, Date.parse("2026-12-27T10:00:30Z"));
  assert.equal(card?.detail, "You earn 16.000đ · 2.1 km");
  assert.equal(news.length, 1);
  assert.deepEqual(describeDriver(state([offer(5)]), state([offer(5)])).news, []);
});

test("the way leads to the store first and then to the customer", () => {
  assert.equal(describeDriver(null, state([order(5, "DRIVER_ASSIGNED")])).card?.detail, "1 Lê Lợi");
  const { card } = describeDriver(null, state([order(5, "PICKED_UP")]));
  assert.deepEqual([card?.title, card?.detail, card?.step], ["Lan", "12 Nguyễn Trãi", 2]);
});

test("the driver hears when the food is ready, not of what they did themselves", () => {
  const titles = (from: string, to: string) =>
    describeDriver(state([order(5, from)]), state([order(5, to)])).news.map(({ title }) => title);
  assert.deepEqual(titles("DRIVER_ASSIGNED", "READY"), ["Order is ready"]);
  assert.deepEqual(titles("READY", "PICKED_UP"), []);
});

test("a cancelled order is told, a delivered one is not", () => {
  const before = state([order(5, "READY")]);
  assert.equal(describeDriver(before, state([], { ended: order(5, "CANCELLED") })).news[0]?.title, "Order cancelled");
  assert.deepEqual(describeDriver(before, state([], { ended: order(5, "DELIVERED") })).news, []);
});
