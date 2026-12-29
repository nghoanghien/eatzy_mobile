import assert from "node:assert/strict";
import { test } from "node:test";
import type { InboxItem } from "@repo/types/restaurant-contract/notifications";
import { noticesOf } from "../notices";

const item = (id: number, orderId?: number, orderStatus?: string, readAt: string | null = null): InboxItem => ({
  id,
  notification: {
    notificationId: id,
    type: "ORDER_STATUS",
    message: "Order operation completed",
    timestamp: "2026-12-29T14:00:00Z",
    destination: "/queue/orders",
    orderId,
    orderStatus,
  },
  createdAt: "2026-12-29T14:00:00Z",
  readAt,
});

test("the notifications of a whole order: each step once, newest first, in words for the customer", () => {
  const sent = ["PENDING", "PREPARING", "PREPARING", "PREPARING", "DRIVER_ASSIGNED", "READY", "DELIVERED", "DELIVERED"];
  const notices = noticesOf(sent.map((status, i) => item(i + 1, 75547, status)).reverse());
  assert.deepEqual(
    notices.map(({ id }) => id),
    [7, 6, 5, 2, 1],
  );
  assert.equal(notices[0]!.notification.title, "Giao hàng thành công");
  assert.ok(notices.every(({ notification }) => notification.message !== "Order operation completed"));
});

test("a step that comes back is told again, and orders do not hide each other", () => {
  const notices = noticesOf([
    item(4, 1, "PREPARING"),
    item(3, 1, "DRIVER_ASSIGNED"),
    item(2, 2, "PREPARING"),
    item(1, 1, "PREPARING"),
  ]);
  assert.equal(notices.length, 4);
});

test("a step is new while one of its notifications is, and what is given stays as it was", () => {
  const items = [item(2, 1, "READY"), item(1, 1, "READY", "2026-12-29T14:01:00Z")];
  assert.equal(noticesOf(items)[0]!.readAt, null);
  assert.equal(items[1]!.readAt, "2026-12-29T14:01:00Z");
});

test("what is not about a known step is shown as it came", () => {
  const items = [item(2, 1, "SOMETHING_NEW"), item(1)];
  assert.deepEqual(noticesOf(items), items);
});
