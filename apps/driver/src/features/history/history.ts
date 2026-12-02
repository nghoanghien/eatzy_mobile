import type { OrderResponse } from "@repo/types";
import { all, contains, oneOf } from "@repo/api/filter";

export type HistoryStatus = "ALL" | "DELIVERED" | "CANCELLED";

/** The others are still on their way. */
export const historyQuestion = (status: HistoryStatus, search: string) =>
  all([
    oneOf("orderStatus", status === "ALL" ? ["DELIVERED", "CANCELLED"] : [status]),
    contains(["restaurantNameSnapshot", "deliveryAddress"], search),
  ]);

export const isDelivered = ({ orderStatus }: OrderResponse) => orderStatus === "DELIVERED";
/** When it was over. */
export const endOf = (order: OrderResponse) => order.deliveredAt ?? order.createdAt;
export const quantityOf = ({ orderItems }: OrderResponse) =>
  (orderItems ?? []).reduce((sum, item) => sum + item.quantity, 0);

/** What came out of it: the share of the platform is what the customer paid for the way less what the driver got. */
export function auditOf(order: OrderResponse, net: number) {
  const gross = Math.max(order.deliveryFee, net);
  const commission = gross - net;
  return { gross, commission, percent: gross > 0 ? Math.round((commission / gross) * 100) : 0 };
}
