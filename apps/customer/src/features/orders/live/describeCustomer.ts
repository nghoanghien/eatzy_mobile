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
const driverOf = ({ driver }: Order) => driver?.name ?? "Tài xế";
const DONE = ["DELIVERED", "CANCELLED", "REJECTED"];

const STAGES: Record<string, Stage> = {
  UNPAID: { status: "Đang chờ bạn chuyển khoản", short: "Chờ tiền", icon: "qrcode", step: 1 },
  PENDING: {
    status: "Đang chờ quán xác nhận",
    short: "Đang chờ",
    icon: "clock.fill",
    step: 1,
    // Only one that was unpaid gets here from another stage
    news: ({ restaurant }) => ["Đã nhận thanh toán", `Đơn đã được gửi tới ${restaurant.name}.`],
  },
  PLACED: { status: "Đang chờ quán xác nhận", short: "Đang chờ", icon: "clock.fill", step: 1 },
  PREPARING: {
    status: "Quán đang chuẩn bị món",
    short: "Đang nấu",
    icon: "frying.pan.fill",
    step: 2,
    news: ({ restaurant }) => ["Quán đã nhận đơn", `${restaurant.name} đang chuẩn bị món cho bạn.`],
  },
  DRIVER_ASSIGNED: {
    status: "Tài xế đang tới quán",
    short: "Tới quán",
    icon: "scooter",
    step: 2,
    news: (order) => ["Đã có tài xế", `${driverOf(order)} đang tới ${order.restaurant.name} lấy món.`],
  },
  READY: {
    status: "Món đã xong, chờ tài xế lấy",
    short: "Món xong",
    icon: "bag.fill",
    step: 2,
    news: ({ restaurant }) => ["Món đã làm xong", `${restaurant.name} đang chờ tài xế lấy món.`],
  },
  PICKED_UP: {
    status: "Đang giao đến bạn",
    short: "Đang giao",
    icon: "scooter",
    step: 3,
    news: (order) => ["Món đang trên đường", `${driverOf(order)} đã lấy món và đang giao đến bạn.`],
  },
  ARRIVED: {
    status: "Tài xế đã tới nơi",
    short: "Đã tới",
    icon: "house.fill",
    step: 4,
    news: (order) => ["Tài xế đã tới nơi", `${driverOf(order)} đang đợi bạn ra nhận món.`],
  },
  DELIVERED: {
    status: "Đã giao thành công",
    short: "Đã giao",
    icon: "checkmark.circle.fill",
    step: 4,
    news: ({ restaurant }) => ["Giao hàng thành công", `Chúc bạn ngon miệng với món của ${restaurant.name}!`],
  },
  CANCELLED: {
    status: "Đơn đã bị huỷ",
    short: "Đã huỷ",
    icon: "xmark.circle.fill",
    step: 0,
    news: ({ restaurant, cancellationReason }) => [
      "Đơn đã bị huỷ",
      cancellationReason
        ? `${restaurant.name}: ${cancellationReason}`
        : `Đơn ở ${restaurant.name} không thực hiện được.`,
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
  const detail = [driver || `Đơn #${order.id} · ${count} món · ${money(order.totalAmount)}`];
  if (others) detail.push(`và ${others} đơn khác`);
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
