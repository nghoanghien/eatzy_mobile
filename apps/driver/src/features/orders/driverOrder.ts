import type { OrderResponse } from "@repo/types";

/** Every order that a driver can have to do with. An offer holds the key of its request. */
export const LIVE_FILTER = `(${["PREPARING", "DRIVER_ASSIGNED", "READY", "PICKED_UP", "ARRIVED"]
  .map((status) => `orderStatus~'${status}'`)
  .join(" or ")}) and requestKey is not null`;

export type Stage = "DRIVER_ASSIGNED" | "READY" | "PICKED_UP" | "ARRIVED";

interface StageInfo {
  title: string;
  /** What sliding says that has been done. */
  slide: string;
  /** To the store, or to the customer. */
  goesTo: "store" | "customer";
  /** Steps of the bar that are done. */
  done: number;
}

export const STAGES: Record<Stage, StageInfo> = {
  DRIVER_ASSIGNED: { title: "Heading to the store", slide: "Waiting for the restaurant", goesTo: "store", done: 1 },
  READY: { title: "Order is ready", slide: "Slide when picked up", goesTo: "store", done: 1 },
  PICKED_UP: { title: "Delivering", slide: "Slide when you arrive", goesTo: "customer", done: 2 },
  ARRIVED: { title: "At the delivery point", slide: "Slide when delivered", goesTo: "customer", done: 3 },
};
export const STEP_NAMES = ["Accepted", "Taken", "Arrived"] as const;

const isStage = (status: string): status is Stage => status in STAGES;
export const stageOf = ({ orderStatus }: OrderResponse): Stage =>
  isStage(orderStatus) ? orderStatus : "DRIVER_ASSIGNED";

/** The backend is still busy with the last step. */
export const isWorking = ({ workflowStatus }: OrderResponse) => !!workflowStatus?.endsWith("_PENDING");

/** Out of what the server sends: the order that is being driven, or else the one that waits for an answer. */
export function sortOut(orders: OrderResponse[]): { active: OrderResponse | null; offer: OrderResponse | null } {
  const active = orders.find((order) => !order.assignedAt && isStage(order.orderStatus)) ?? null;
  const offer = active
    ? null
    : (orders.find(
        ({ assignedAt, orderStatus }) => assignedAt || (assignedAt === undefined && orderStatus === "PREPARING"),
      ) ?? null);
  return { active, offer };
}

const PAYMENTS: Record<string, string> = {
  EATZYPAY: "Eatzy Wallet",
  WALLET: "Eatzy Wallet",
  VNPAY: "VNPay",
  SEPAY: "Bank transfer",
  CASH: "Cash",
  COD: "Cash",
};
export const paymentOf = (method: string) => PAYMENTS[method] ?? method;

/**
 * What the driver keeps. Before the order is settled the server does not say, and it is the delivery fee less the share
 * of the platform, in percent.
 */
export function netEarningOf(order: OrderResponse, commissionRate: number) {
  return order.driverNetEarning ?? Math.round(order.deliveryFee * (1 - commissionRate / 100));
}
