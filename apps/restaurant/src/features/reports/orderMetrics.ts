import type { ReportOrder } from "../../services/restaurant-api/reports";
export function orderMetrics(orders: ReportOrder[]) {
  const hours = Array.from({ length: 24 }, (_, hour) => ({
    label: `${String(hour).padStart(2, "0")}:00`,
    count: 0,
  }));
  const methods = new Map<string, number>();
  let delivered = 0,
    cancelled = 0,
    gmv = 0;
  for (const order of orders) {
    if (order.status === "DELIVERED") delivered++;
    if (["CANCELLED", "REJECTED"].includes(order.status)) cancelled++;
    if (order.status === "DELIVERED" && order.paymentStatus === "PAID")
      gmv += order.totalAmount;
    const method = order.paymentMethod || "Chưa xác định";
    methods.set(method, (methods.get(method) ?? 0) + 1);
    const date = new Date(Date.parse(order.orderTime) + 7 * 3600000);
    if (!Number.isFinite(date.getTime()))
      throw Error("Thời gian đơn không hợp lệ.");
    hours[date.getUTCHours()]!.count++;
  }
  return {
    total: orders.length,
    delivered,
    cancelled,
    gmv,
    hours,
    methods: [...methods].map(([label, count]) => ({ label, count })),
  };
}
