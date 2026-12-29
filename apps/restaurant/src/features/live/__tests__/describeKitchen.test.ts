import assert from "node:assert/strict";
import { test } from "node:test";
import { describeKitchen } from "../describeKitchen";

const order = (id: number, orderStatus: string) => ({
  id,
  orderStatus: orderStatus as never,
  totalAmount: 120_000,
  orderItems: [{ quantity: 2 }],
});
const kitchen = (...orders: ReturnType<typeof order>[]) => ({ name: "Phở Hà Nội", isOpen: true, orders });

test("a closed store without orders has no card", () =>
  assert.equal(describeKitchen(null, { ...kitchen(), isOpen: false }).card, null));

test("a closed store still finishes its orders", () =>
  assert.equal(
    describeKitchen(null, { ...kitchen(order(1, "PREPARING")), isOpen: false }).card?.status,
    "1 in the kitchen",
  ));

test("new orders come before the others", () => {
  const { card } = describeKitchen(null, kitchen(order(1, "PREPARING"), order(2, "PENDING"), order(3, "READY")));
  assert.deepEqual([card?.status, card?.short, card?.detail], ["1 new order", "1 new", "1 new · 1 cooking · 1 ready"]);
  assert.match(card!.url, /order=2$/);
});

test("each new order is told once", () => {
  const { news } = describeKitchen(kitchen(order(1, "PENDING")), kitchen(order(1, "PENDING"), order(2, "PENDING")));
  assert.deepEqual(
    news.map(({ title, body }) => [title, body]),
    [["New order #2", "2 dishes · 120.000đ. Waiting for your confirmation."]],
  );
});

test("nothing is told on the first look, nor of what the store did itself", () => {
  assert.deepEqual(describeKitchen(null, kitchen(order(1, "PENDING"))).news, []);
  assert.deepEqual(describeKitchen(kitchen(order(1, "PENDING")), kitchen(order(1, "PREPARING"))).news, []);
});

test("the kitchen hears of an order once it is confirmed", () => {
  const inKitchen = (...orders: ReturnType<typeof order>[]) => ({ ...kitchen(...orders), isKitchen: true });
  const titles = (before: string, after: string) =>
    describeKitchen(inKitchen(order(1, before)), inKitchen(order(1, after))).news.map(({ title }) => title);
  assert.deepEqual(describeKitchen(inKitchen(), inKitchen(order(1, "PENDING"))).news, []);
  assert.deepEqual(titles("PENDING", "PREPARING"), ["Order #1 to cook"]);
  assert.deepEqual(titles("PREPARING", "DRIVER_ASSIGNED"), []);
});
