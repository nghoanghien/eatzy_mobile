import { count, vnd } from "@repo/app-ui/format";
import type { LiveCard, News } from "@repo/app-ui/order-live";
import type { RestaurantOrderDto } from "@/services/restaurant-api";

type Order = Pick<RestaurantOrderDto, "id" | "orderStatus" | "totalAmount"> & { orderItems: { quantity: number }[] };

export interface KitchenState {
  name: string;
  isOpen: boolean;
  /** Cooks what others have confirmed, and hears of an order only then. */
  isKitchen?: boolean;
  /** Those that are still in the store. */
  orders: Order[];
}

const GREEN = "#A3E635";
const AMBER = "#FBBF24";
const HOME = "eatzy-restaurant://orders";
const urlOf = (id: number) => `${HOME}?order=${id}`;

export function describeKitchen(
  before: KitchenState | null,
  { name, isOpen, isKitchen, orders }: KitchenState,
): { card: LiveCard | null; news: News[] } {
  const having = (...statuses: string[]) => orders.filter(({ orderStatus }) => statuses.includes(orderStatus));
  const waiting = having("PENDING");
  // A driver may be on the way while the dishes are still being made
  const cooking = having("PREPARING", "DRIVER_ASSIGNED");
  const ready = having("READY");

  const news: News[] = [];
  if (before)
    for (const order of orders) {
      const last = before.orders.find(({ id }) => id === order.id);
      const items = order.orderItems.reduce((sum, { quantity }) => sum + quantity, 0);
      if (isKitchen) {
        if (order.orderStatus === "PREPARING" && (!last || last.orderStatus === "PENDING"))
          news.push({
            id: `order-${order.id}`,
            title: `Order #${order.id} to cook`,
            body: `${count(items, "dish", "dishes")}. It has been confirmed.`,
            url: urlOf(order.id),
          });
        continue;
      }
      if (!last && order.orderStatus === "PENDING")
        news.push({
          id: `order-${order.id}`,
          title: `New order #${order.id}`,
          body: `${count(items, "dish", "dishes")} · ${vnd(order.totalAmount)}. Waiting for your confirmation.`,
          url: urlOf(order.id),
        });
      if (last && last.orderStatus !== order.orderStatus && order.orderStatus === "DRIVER_ASSIGNED")
        news.push({
          id: `order-${order.id}`,
          title: `Driver found for order #${order.id}`,
          body: "The driver is on the way to your store.",
          url: urlOf(order.id),
        });
    }

  if (!isOpen && orders.length === 0) return { card: null, news };
  const isNew = waiting.length > 0;
  return {
    news,
    card: {
      title: name,
      status: isNew
        ? count(waiting.length, "new order")
        : cooking.length
          ? `${cooking.length} in the kitchen`
          : ready.length
            ? `${ready.length} waiting for the driver`
            : "Open for orders",
      detail: `${waiting.length} new · ${cooking.length} cooking · ${ready.length} ready`,
      short: isNew ? `${waiting.length} new` : orders.length ? count(orders.length, "order") : "Open",
      icon: isNew ? "bell.fill" : cooking.length ? "frying.pan.fill" : ready.length ? "bag.fill" : "storefront.fill",
      step: 0,
      steps: 0,
      tint: isNew ? AMBER : GREEN,
      url: isNew ? urlOf(waiting[0]!.id) : HOME,
    },
  };
}
