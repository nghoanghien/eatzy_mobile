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
export const paymentMethods = ["COD", "CASH", "VNPAY", "SEPAY", "WALLET"] as const;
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
export { vietnamDay } from "@repo/types/restaurant-contract/time";
import { vietnamDay } from "@repo/types/restaurant-contract/time";

export function historyFilter(filters: HistoryFilters): string | undefined {
  const parts: string[] = [];
  if (filters.status) {
    if (!orderStates.some((state) => state === filters.status)) fail("The order status is not valid.");
    parts.push(`orderStatus:'${filters.status}'`);
  }
  if (filters.payment) {
    if (!paymentMethods.some((method) => method === filters.payment)) fail("The payment method is not valid.");
    parts.push(`(paymentMethod:'${filters.payment}' or paymentMethod:'${filters.payment.toLowerCase()}')`);
  }
  if (filters.paymentStatus) {
    if (!["PENDING", "PAID", "FAILED", "REFUNDED"].includes(filters.paymentStatus))
      fail("The payment status is not valid.");
    parts.push(`paymentStatus:'${filters.paymentStatus}'`);
  }
  const from = filters.from ? vietnamDay(filters.from) : undefined;
  const to = filters.to ? vietnamDay(filters.to, true) : undefined;
  if (from && to && from > to) fail("The first day must not be after the last day.");
  if (from) parts.push(`createdAt>:'${from}'`);
  if (to) parts.push(`createdAt<:'${to}'`);
  return parts.length ? parts.join(" and ") : undefined;
}
// Explicit UTC+7 avoids depending on the Android device timezone or Intl support.
export function vietnamDateTime(iso: string): string {
  const value = new Date(Date.parse(iso) + 7 * 3600000);
  if (!Number.isFinite(value.getTime())) return "No valid time";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(value.getUTCHours())}:${pad(value.getUTCMinutes())} ${pad(value.getUTCDate())}/${pad(value.getUTCMonth() + 1)}/${value.getUTCFullYear()}`;
}
