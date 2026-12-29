import type { InboxItem } from "@repo/types/restaurant-contract/notifications";

/** What the server writes is partly meant for its own log ("Order operation completed"). */
const WORDS: Record<string, [title: string, message: string]> = {
  PENDING: ["Order placed", "Waiting for the store to confirm it."],
  PLACED: ["Order placed", "Waiting for the store to confirm it."],
  PREPARING: ["Order confirmed", "The store is preparing your food."],
  DRIVER_ASSIGNED: ["Driver found", "Your driver is on the way to the store."],
  READY: ["Food is ready", "It is waiting for the driver to pick it up."],
  PICKED_UP: ["On the way", "Your driver has the food and is coming to you."],
  ARRIVED: ["Driver arrived", "Your driver is waiting for you."],
  DELIVERED: ["Order delivered", "Enjoy your meal!"],
  CANCELLED: ["Order cancelled", "Your order could not be completed."],
  REJECTED: ["Order cancelled", "The store could not take this order."],
};

/**
 * The inbox as the customer reads it, newest first: each step of an order once. The server also tells what goes on
 * within a step, such as the search for a driver.
 */
export function noticesOf(items: InboxItem[]): InboxItem[] {
  const steps = new Map<number, InboxItem>();
  const notices: InboxItem[] = [];
  for (const item of [...items].reverse()) {
    const { orderId, orderStatus } = item.notification;
    const words = orderStatus ? WORDS[orderStatus] : undefined;
    if (!orderId || !words) {
      notices.push(item);
      continue;
    }
    const last = steps.get(orderId);
    if (last && last.notification.orderStatus === orderStatus) {
      if (item.readAt === null) last.readAt = null;
      continue;
    }
    const notice = { ...item, notification: { ...item.notification, title: words[0], message: words[1] } };
    steps.set(orderId, notice);
    notices.push(notice);
  }
  return notices.reverse();
}
