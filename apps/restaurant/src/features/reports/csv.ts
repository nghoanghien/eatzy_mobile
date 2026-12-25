import {
  decodeOrderReport,
  validateCsvPeriod,
  type ReportOrder,
  type ReportPeriod,
} from "../../services/restaurant-api/reports";
import { cancelled } from "../../services/restaurant-api/errors";
function cell(value: unknown): string {
  if (typeof value === "number" && !Number.isFinite(value))
    throw Error("Số liệu CSV không hợp lệ.");
  let text = value == null ? "" : String(value);
  if (
    typeof value === "string" &&
    (/^[\s\u0000-\u001f\u200b-\u200f\ufeff]*[=+@-]/.test(text) ||
      /^[\t\r\n]/.test(text))
  )
    text = "'" + text;
  return `"${text.replace(/"/g, '""')}"`;
}
export function orderCsv(input: ReportOrder[]): string {
  const orders = decodeOrderReport(input);
  if (orders.length > 500)
    throw Error("CSV giới hạn 500 đơn; hãy chọn kỳ ngắn hơn.");
  const ids = new Set<string>();
  const rows: unknown[][] = [
    [
      "Order ID",
      "Order code",
      "Customer",
      "Phone",
      "Created at",
      "Delivered at",
      "Status",
      "Payment method",
      "Payment status",
      "Food subtotal",
      "Delivery fee",
      "Discount",
      "Total",
      "Items",
      "Cancellation reason",
    ],
  ];
  for (const order of orders) {
    if (ids.has(order.id)) throw Error("Báo cáo có ID đơn trùng.");
    ids.add(order.id);
    rows.push([
      order.id,
      order.orderCode,
      order.customerName,
      order.customerPhone,
      order.orderTime,
      order.deliveredTime,
      order.status,
      order.paymentMethod,
      order.paymentStatus,
      order.subtotal,
      order.deliveryFee,
      order.discountAmount,
      order.totalAmount,
      order.itemsCount,
      order.cancellationReason,
    ]);
  }
  return (
    "\uFEFF" + rows.map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n"
  );
}
export async function prepareOrderCsv(
  period: ReportPeriod,
  read: (period: ReportPeriod, signal?: AbortSignal) => Promise<ReportOrder[]>,
  current: () => boolean,
  signal?: AbortSignal,
) {
  validateCsvPeriod(period);
  if (!current() || signal?.aborted) throw cancelled();
  const rows = await read(period, signal);
  if (!current() || signal?.aborted) throw cancelled();
  if (
    rows.some(
      (row) =>
        Date.parse(row.orderTime) < Date.parse(period.startDate) ||
        Date.parse(row.orderTime) > Date.parse(period.endDate),
    )
  )
    throw Error("Server trả đơn ngoài kỳ đã chọn; chưa thể tạo CSV.");
  return orderCsv(rows);
}
