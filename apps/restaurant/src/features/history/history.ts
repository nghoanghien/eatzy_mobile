import { RestaurantApiError } from "../../services/restaurant-api/errors";
export const orderStates = [
  "PENDING",
  "PREPARING",
  "DRIVER_ASSIGNED",
  "READY",
  "PICKED_UP",
  "ARRIVED",
  "DELIVERED",
  "REJECTED",
  "CANCELLED",
] as const;
export const paymentMethods = ["COD", "CASH", "VNPAY", "WALLET"] as const;
export type HistoryFilters = {
  from: string;
  to: string;
  status: string;
  payment: string;
  paymentStatus: string;
};
export const emptyHistoryFilters = (): HistoryFilters => ({
  from: "",
  to: "",
  status: "",
  payment: "",
  paymentStatus: "",
});
const fail = (message: string): never => {
  throw new RestaurantApiError(message, 400);
};
export function vietnamDay(value: string, end = false): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return fail("Ngày phải theo định dạng YYYY-MM-DD.");
  const year = Number(match[1]),
    month = Number(match[2]),
    day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    year < 1900 ||
    year > 9998 ||
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  )
    return fail("Ngày không tồn tại.");
  return new Date(
    check.getTime() - 7 * 3600000 + (end ? 86400000 - 1 : 0),
  ).toISOString();
}
export function historyFilter(filters: HistoryFilters): string | undefined {
  const parts: string[] = [];
  if (filters.status) {
    if (!orderStates.some((state) => state === filters.status))
      fail("Trạng thái đơn không hợp lệ.");
    parts.push(`orderStatus:'${filters.status}'`);
  }
  if (filters.payment) {
    if (!paymentMethods.some((method) => method === filters.payment))
      fail("Phương thức thanh toán không hợp lệ.");
    parts.push(
      `(paymentMethod:'${filters.payment}' or paymentMethod:'${filters.payment.toLowerCase()}')`,
    );
  }
  if (filters.paymentStatus) {
    if (
      !["PENDING", "PAID", "FAILED", "REFUNDED"].includes(filters.paymentStatus)
    )
      fail("Trạng thái thanh toán không hợp lệ.");
    parts.push(`paymentStatus:'${filters.paymentStatus}'`);
  }
  const from = filters.from ? vietnamDay(filters.from) : undefined;
  const to = filters.to ? vietnamDay(filters.to, true) : undefined;
  if (from && to && from > to)
    fail("Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.");
  if (from) parts.push(`createdAt>:'${from}'`);
  if (to) parts.push(`createdAt<:'${to}'`);
  return parts.length ? parts.join(" and ") : undefined;
}
// Explicit UTC+7 avoids depending on the Android device timezone or Intl support.
export function vietnamDateTime(iso: string): string {
  const value = new Date(Date.parse(iso) + 7 * 3600000);
  if (!Number.isFinite(value.getTime())) return "Không có thời gian hợp lệ";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(value.getUTCHours())}:${pad(value.getUTCMinutes())} ${pad(value.getUTCDate())}/${pad(value.getUTCMonth() + 1)}/${value.getUTCFullYear()}`;
}
