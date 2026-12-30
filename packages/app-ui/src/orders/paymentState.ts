import type { OrderResponse } from "@repo/types";

export type PaymentState = "PAID" | "REFUNDED" | "CANCELLED" | "UNPAID";

/** Whoever ended it: the backend calls each of them `REJECTED`. */
export const isCancelled = ({ orderStatus }: Pick<OrderResponse, "orderStatus">) =>
  orderStatus === "CANCELLED" || orderStatus === "REJECTED";

/** What happened to the money of an order. One that was cancelled before anybody paid was never charged. */
export function paymentStateOf(order: Pick<OrderResponse, "paymentStatus" | "orderStatus">): PaymentState {
  const { paymentStatus } = order;
  if (paymentStatus === "PAID" || paymentStatus === "REFUNDED" || paymentStatus === "CANCELLED") return paymentStatus;
  return isCancelled(order) ? "CANCELLED" : "UNPAID";
}
