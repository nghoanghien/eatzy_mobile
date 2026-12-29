import type { OrderResponse } from "@repo/types";

type Order = Pick<OrderResponse, "orderStatus" | "workflowStatus" | "paymentMethod">;

/** Placed, but the store only hears of it once the money of the customer is there. */
export const awaitsTransfer = ({ orderStatus, workflowStatus, paymentMethod }: Order) =>
  paymentMethod === "SEPAY" &&
  orderStatus === "PENDING" &&
  (workflowStatus === "WAITING_PAYMENT" || workflowStatus === "INITIATE_PENDING");

/** How far the order is, to the customer: one that is not paid yet does not wait for the store. */
export const stageOf = (order: Order) => (awaitsTransfer(order) ? "UNPAID" : order.orderStatus);
