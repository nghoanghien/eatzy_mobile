import type { OrderResponse } from "@repo/types";

type Order = Pick<OrderResponse, "orderStatus" | "workflowStatus" | "paymentMethod">;

/** Placed, but the store only hears of it once the money of the customer is there. */
const isHeldBack = ({ orderStatus, workflowStatus }: Order) =>
  orderStatus === "PENDING" && (workflowStatus === "WAITING_PAYMENT" || workflowStatus === "INITIATE_PENDING");

export const awaitsTransfer = (order: Order) => order.paymentMethod === "SEPAY" && isHeldBack(order);
export const awaitsVnpay = (order: Order) => order.paymentMethod === "VNPAY" && isHeldBack(order);
export const awaitsPayment = (order: Order) => awaitsTransfer(order) || awaitsVnpay(order);

/** How far the order is, to the customer: one that is not paid yet does not wait for the store. */
export const stageOf = (order: Order) => (awaitsPayment(order) ? "UNPAID" : order.orderStatus);
