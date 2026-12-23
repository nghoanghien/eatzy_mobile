import assert from "node:assert/strict";
import { test } from "node:test";
import { mockDb } from "@repo/mock";
import { createCustomerMock } from "../customerMock";
import { createSampleChat } from "../mockChat";

const CURRENT = ["PENDING", "PREPARING", "DRIVER_ASSIGNED", "READY", "PICKED_UP", "ARRIVED"]
  .map((status) => `orderStatus~'${status}'`)
  .join(" or ");

function start() {
  let now = Date.parse("2026-12-28T05:00:00Z");
  const call = createCustomerMock(() => now);
  const ask = (url: string, method = "GET", data?: any, params?: any) =>
    (call(`/api/v1${url}`, method, data, params) as any).data;
  // Each order takes a cart away
  const place = (cart = mockDb.getMyCarts()[0]!) =>
    ask("/orders", "POST", {
      customer: { id: 1 },
      restaurant: { id: cart.restaurant.id },
      deliveryAddress: "85 Nguyễn Huệ",
      deliveryLatitude: 10.7725,
      deliveryLongitude: 106.698,
      deliveryFee: 16000,
      paymentMethod: "COD",
      orderItems: cart.cartItems.map(({ dish, quantity }) => ({ dish: { id: dish.id }, quantity })),
    });
  const current = () => ask("/orders/my-customer", "GET", undefined, { filter: CURRENT }).result;
  return { ask, place, current, wait: (seconds: number) => (now += seconds * 1000) };
}
const isRefused = (status: number) => (error: any) => error.response.status === status;

test("an order that was placed takes the cart, gets a driver and arrives", () => {
  const { ask, place, current, wait } = start();
  const cart = mockDb.getMyCarts()[0]!;
  const total = cart.cartItems.reduce((sum, item) => sum + item.totalPrice, 0);
  const { id, subtotal, totalAmount } = place(cart);
  assert.equal(subtotal, total);
  assert.equal(totalAmount, total + 16000);
  assert.ok(!mockDb.getMyCarts().some((one) => one.id === cart.id));

  assert.equal(current()[0].id, id);
  assert.equal(current()[0].orderStatus, "PENDING");
  assert.equal(current()[0].driver, undefined);
  const seen = new Set<string>();
  for (let i = 0; i < 125; i++) {
    seen.add(ask(`/orders/${id}`).orderStatus);
    wait(1);
  }
  assert.deepEqual([...seen], ["PENDING", "PREPARING", "DRIVER_ASSIGNED", "READY", "PICKED_UP", "ARRIVED"]);
  assert.ok(ask(`/orders/${id}`).driver.latitude);
  wait(10);
  assert.ok(!current().some((order: any) => order.id === id));
  assert.equal(ask(`/orders/${id}`).paymentStatus, "PAID");
});

test("only an order that nobody took yet can be cancelled", () => {
  const { ask, place, current, wait } = start();
  const cancel = (id: number, reason?: string) => ask(`/orders/${id}/customer/cancel`, "PATCH", {}, { reason });
  const first = place().id;
  assert.throws(() => cancel(first), isRefused(400));
  assert.equal(cancel(first, "Đặt nhầm món").orderStatus, "CANCELLED");
  wait(60);
  assert.equal(ask(`/orders/${first}`).cancellationReason, "Đặt nhầm món");
  assert.ok(!current().some((order: any) => order.id === first));

  const second = place().id;
  wait(20);
  assert.throws(() => cancel(second, "Đổi ý"), isRefused(400));
  // The one of the sample data goes on waiting
  const waiting = current().find((order: any) => order.orderStatus === "PLACED");
  assert.equal(waiting.driver, undefined);
  assert.equal(cancel(waiting.id, "Đổi ý").orderStatus, "CANCELLED");
});

test("the other one in a chat is seen writing, and answers", () => {
  const waiting: (() => void)[] = [];
  const chat = createSampleChat("DRIVER", (run) => void waiting.push(run));
  const heard: any[] = [];
  chat.greet(24900);
  assert.equal(chat.unread(24900), 1);
  chat.read(24900);
  assert.equal(chat.unread(24900), 0);
  chat.subscribe("/user/queue/chat/order/24900", (message) => heard.push(message));
  const stop = chat.subscribe("/user/queue/chat/order/24900/typing", (message) => heard.push(message));
  chat.publish("/app/chat/24900", { message: "Mình tới rồi" });
  waiting.forEach((run) => run());
  assert.deepEqual(heard.map(({ senderType, message }) => [senderType, message]).slice(0, 3), [
    ["DRIVER", "Mình tới rồi"],
    ["CUSTOMER", "TYPING"],
    ["CUSTOMER", "STOPPED"],
  ]);
  assert.equal(heard[3].senderType, "CUSTOMER");
  assert.equal(chat.history(24900).length, 3);
  stop();
  chat.publish("/app/typing/24900", { message: "TYPING" });
  assert.equal(heard.length, 4);
});

test("what Eatzy says follows the order, and is new until it was read", () => {
  const { ask, place, wait } = start();
  const list = () => ask("/notifications").items;
  assert.equal(list().filter((item: any) => !item.readAt).length, 1);
  const { id } = place();
  wait(30);
  assert.equal(list()[0].notification.message, `Order #${id} has a driver.`);
  assert.equal(list().filter((item: any) => !item.readAt).length, 4);
  ask("/notifications/read-all", "PUT");
  assert.ok(list().every((item: any) => item.readAt));
});
