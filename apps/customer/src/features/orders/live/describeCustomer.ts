import type { LiveCard, News } from "@repo/app-ui/order-live";
import type { OrderResponse } from "@repo/types";
import { stageOf as stageNameOf } from "../../bank-transfer/awaitsTransfer";

type Order = Pick<OrderResponse, "id" | "orderStatus" | "totalAmount" | "orderItems" | "cancellationReason"> &
  Partial<Pick<OrderResponse, "workflowStatus" | "paymentMethod" | "createdAt">> & {
    restaurant: Pick<OrderResponse["restaurant"], "name">;
    driver?: Pick<NonNullable<OrderResponse["driver"]>, "name" | "vehicleLicensePlate">;
  };

interface Stage {
  status: string;
  short: string;
  icon: string;
  step: number;
  /** What the notification says when the order gets here. Nothing for what the customer has just done. */
  news?: (order: Order) => [title: string, body: string];
}

const GREEN = "#A3E635";
const RED = "#F87171";
const STEPS = 4;
const driverOf = ({ driver }: Order) => driver?.name ?? "Your driver";
const DONE = ["DELIVERED", "CANCELLED", "REJECTED"];

const STAGES: Record<string, Stage> = {
  UNPAID: { status: "Waiting for your transfer", short: "Unpaid", icon: "qrcode", step: 1 },
  PENDING: {
    status: "Waiting for the store",
    short: "Waiting",
    icon: "clock.fill",
    step: 1,
    // Only one that was unpaid gets here from another stage
    news: ({ restaurant }) => ["Payment received", `Your order was sent to ${restaurant.name}.`],
  },
  PLACED: { status: "Waiting for the store", short: "Waiting", icon: "clock.fill", step: 1 },
  PREPARING: {
    status: "The store is preparing your food",
    short: "Cooking",
    icon: "frying.pan.fill",
    step: 2,
    news: ({ restaurant }) => ["Order confirmed", `${restaurant.name} is preparing your food.`],
  },
  DRIVER_ASSIGNED: {
    status: "Driver on the way to the store",
    short: "To store",
    icon: "scooter",
    step: 2,
    news: (order) => ["Driver found", `${driverOf(order)} is on the way to ${order.restaurant.name}.`],
  },
  READY: {
    status: "Ready, waiting for the driver",
    short: "Ready",
    icon: "bag.fill",
    step: 2,
    news: ({ restaurant }) => ["Food is ready", `${restaurant.name} is waiting for the driver.`],
  },
  PICKED_UP: {
    status: "On the way to you",
    short: "En route",
    icon: "scooter",
    step: 3,
    news: (order) => ["On the way", `${driverOf(order)} has your food and is coming to you.`],
  },
  ARRIVED: {
    status: "Your driver has arrived",
    short: "Arrived",
    icon: "house.fill",
    step: 4,
    news: (order) => ["Driver arrived", `${driverOf(order)} is waiting for you.`],
  },
  DELIVERED: {
    status: "Delivered",
    short: "Delivered",
    icon: "checkmark.circle.fill",
    step: 4,
    news: ({ restaurant }) => ["Order delivered", `Enjoy your meal from ${restaurant.name}!`],
  },
  CANCELLED: {
    status: "Order cancelled",
    short: "Cancelled",
    icon: "xmark.circle.fill",
    step: 0,
    news: ({ restaurant, cancellationReason }) => [
      "Order cancelled",
      cancellationReason
        ? `${restaurant.name}: ${cancellationReason}`
        : `Your order at ${restaurant.name} could not be completed.`,
    ],
  },
};
STAGES.REJECTED = STAGES.CANCELLED!;

const nameOf = (order: Order) => stageNameOf({ ...order, paymentMethod: order.paymentMethod ?? "" });
const stageOf = (order: Order) => STAGES[nameOf(order)] ?? STAGES.PENDING!;
const urlOf = (id: number) => `eatzy-customer://home?order=${id}`;
const money = (value: number) => `${Math.round(value).toLocaleString("vi-VN")}đ`;

export const isDone = ({ orderStatus }: Pick<Order, "orderStatus">) => DONE.includes(orderStatus);

function cardOf(order: Order, others: number): LiveCard {
  const { status, short, icon, step } = stageOf(order);
  const count = order.orderItems.reduce((sum, { quantity }) => sum + quantity, 0);
  const driver = [order.driver?.name, order.driver?.vehicleLicensePlate].filter(Boolean).join(" · ");
  const detail = [
    driver || `Order #${order.id} · ${count} ${count === 1 ? "item" : "items"} · ${money(order.totalAmount)}`,
  ];
  if (others) detail.push(`and ${others} more`);
  return {
    title: order.restaurant.name,
    status,
    short,
    icon,
    step,
    steps: STEPS,
    detail: detail.join(" · "),
    tint: order.orderStatus === "CANCELLED" || order.orderStatus === "REJECTED" ? RED : GREEN,
    url: urlOf(order.id),
  };
}

/** `now` holds the orders on their way, and once more those that have just come to an end. */
export function describeCustomer(before: Order[] | null, now: Order[]): { card: LiveCard | null; news: News[] } {
  const news = (before ? now : []).flatMap((order) => {
    const last = before!.find(({ id }) => id === order.id);
    const text = last && nameOf(last) !== nameOf(order) ? stageOf(order).news?.(order) : undefined;
    return text ? [{ id: `order-${order.id}`, title: text[0], body: text[1], url: urlOf(order.id) }] : [];
  });
  // The one that arrives first; of two at the same step, the newer
  const [first, ...rest] = now
    .filter((order) => !isDone(order))
    .sort((a, b) => stageOf(b).step - stageOf(a).step || b.id - a.id);
  // The last state is shown once: the look after it no longer has the order
  const shown = first ?? now.find(isDone);
  return { card: shown ? cardOf(shown, rest.length) : null, news };
}
