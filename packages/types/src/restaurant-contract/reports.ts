import type {
  FullReportDTO,
  RevenueReportItemDTO,
  OrderReportItemDTO,
  MenuSummaryDTO,
} from "../report";
import {
  schema,
  type Schema,
  record,
  list,
  text,
  numeric,
  integer,
  instant,
  fail,
} from "./schema";
import { invalidResponse, RestaurantApiError } from "./errors";
import { vietnamDay } from "./time";
export type RevenueRow = RevenueReportItemDTO;
export type ReportOrder = OrderReportItemDTO;
export type FullReport = FullReportDTO;
export type MenuReport = MenuSummaryDTO;
function numbers<K extends string>(
  value: Record<string, unknown>,
  keys: readonly K[],
): Record<K, number> {
  return Object.fromEntries(
    keys.map((key) => [key, numeric(value[key])]),
  ) as Record<K, number>;
}
function counts<K extends string>(
  value: Record<string, unknown>,
  keys: readonly K[],
): Record<K, number> {
  return Object.fromEntries(
    keys.map((key) => [key, integer(value[key])]),
  ) as Record<K, number>;
}
function texts<K extends string>(
  value: Record<string, unknown>,
  keys: readonly K[],
): Record<K, string> {
  return Object.fromEntries(
    keys.map((key) => [key, text(value[key])]),
  ) as Record<K, string>;
}
export const revenueRowSchema = schema<RevenueRow>((input) => {
  const row = record(input);
  vietnamDay(text(row.date));
  numbers(row, [
    "foodRevenue",
    "deliveryFee",
    "discountAmount",
    "commissionAmount",
    "netRevenue",
  ]);
  counts(row, ["totalOrders"]);
  return {
    date: text(row.date),
    ...numbers(row, [
      "foodRevenue",
      "deliveryFee",
      "discountAmount",
      "commissionAmount",
      "netRevenue",
    ]),
    totalOrders: integer(row.totalOrders),
  };
});
export const orderReportSchema = schema<ReportOrder>((input) => {
  const row = record(input);
  if (!/^[1-9]\d*$/.test(text(row.id))) fail("Invalid order ID.");
  for (const key of [
    "orderCode",
    "customerName",
    "customerPhone",
    "status",
    "paymentMethod",
    "paymentStatus",
  ])
    text(row[key]);
  instant(row.orderTime);
  if (row.deliveredTime !== null) instant(row.deliveredTime);
  numbers(row, ["subtotal", "deliveryFee", "discountAmount", "totalAmount"]);
  counts(row, ["itemsCount"]);
  if (row.cancellationReason !== undefined) text(row.cancellationReason);
  return {
    ...texts(row, [
      "id",
      "orderCode",
      "customerName",
      "customerPhone",
      "status",
      "paymentMethod",
      "paymentStatus",
    ]),
    orderTime: instant(row.orderTime),
    deliveredTime:
      row.deliveredTime === null ? null : instant(row.deliveredTime),
    ...numbers(row, [
      "subtotal",
      "deliveryFee",
      "discountAmount",
      "totalAmount",
    ]),
    itemsCount: integer(row.itemsCount),
    ...(row.cancellationReason === undefined
      ? {}
      : { cancellationReason: text(row.cancellationReason) }),
  };
});
export const fullReportSchema = schema<FullReport>((input) => {
  const row = record(input);
  numbers(row, [
    "totalRevenue",
    "netRevenue",
    "cancelRate",
    "averageOrderValue",
    "averageRating",
  ]);
  counts(row, [
    "totalOrders",
    "completedOrders",
    "cancelledOrders",
    "totalReviews",
  ]);
  text(row.topPerformingDish);
  list(row.revenueChart).forEach((item) => revenueRowSchema.parse(item));
  list(row.orderStatusBreakdown).forEach((input) => {
    const item = record(input);
    text(item.status);
    integer(item.count);
    numeric(item.percent);
  });
  return {
    ...numbers(row, [
      "totalRevenue",
      "netRevenue",
      "cancelRate",
      "averageOrderValue",
      "averageRating",
    ]),
    ...counts(row, [
      "totalOrders",
      "completedOrders",
      "cancelledOrders",
      "totalReviews",
    ]),
    topPerformingDish: text(row.topPerformingDish),
    revenueChart: list(row.revenueChart).map((item) =>
      revenueRowSchema.parse(item),
    ),
    orderStatusBreakdown: list(row.orderStatusBreakdown).map((input) => {
      const item = record(input);
      return {
        status: text(item.status),
        count: integer(item.count),
        percent: numeric(item.percent),
      };
    }),
  };
});
export const menuReportSchema = schema<MenuReport>((input) => {
  const row = record(input);
  counts(row, ["totalDishes", "activeDishes", "outOfStockDishes"]);
  for (const key of ["topSellingDishes", "lowPerformingDishes"])
    list(row[key]).forEach((input) => {
      const item = record(input);
      for (const key of [
        "dishId",
        "dishName",
        "categoryName",
        "imageUrl",
        "trend",
      ])
        text(item[key]);
      numbers(item, ["price", "totalRevenue", "averageRating", "trendPercent"]);
      counts(item, ["totalOrdered", "reviewCount"]);
    });
  list(row.categoryBreakdown).forEach((input) => {
    const item = record(input);
    text(item.categoryId);
    text(item.categoryName);
    counts(item, ["totalDishes", "totalOrdered"]);
    numbers(item, ["totalRevenue", "percentOfTotal"]);
  });
  const dishes = (input: unknown) =>
    list(input).map((input) => {
      const item = record(input);
      return {
        ...texts(item, [
          "dishId",
          "dishName",
          "categoryName",
          "imageUrl",
          "trend",
        ]),
        ...numbers(item, [
          "price",
          "totalRevenue",
          "averageRating",
          "trendPercent",
        ]),
        ...counts(item, ["totalOrdered", "reviewCount"]),
      };
    });
  return {
    ...counts(row, ["totalDishes", "activeDishes", "outOfStockDishes"]),
    topSellingDishes: dishes(row.topSellingDishes),
    lowPerformingDishes: dishes(row.lowPerformingDishes),
    categoryBreakdown: list(row.categoryBreakdown).map((input) => {
      const item = record(input);
      return {
        ...texts(item, ["categoryId", "categoryName"]),
        ...counts(item, ["totalDishes", "totalOrdered"]),
        ...numbers(item, ["totalRevenue", "percentOfTotal"]),
      };
    }),
  };
});
export function schemaDecoder<T>(check: Pick<Schema<T>, "safeParse">) {
  return (input: unknown): T => {
    const result = check.safeParse(input);
    if (!result.success) return invalidResponse();
    return result.data;
  };
}
export const decodeFullReport = schemaDecoder(fullReportSchema);
export const decodeRevenueReport = schemaDecoder(
  schema<RevenueRow[]>((input) =>
    list(input).map((item) => revenueRowSchema.parse(item)),
  ),
);
export const decodeOrderReport = schemaDecoder(
  schema<ReportOrder[]>((input) =>
    list(input).map((item) => orderReportSchema.parse(item)),
  ),
);
export const decodeMenuReport = schemaDecoder(menuReportSchema);
export type ReportPeriod = { startDate: string; endDate: string };
export function validateReportPeriod(period: ReportPeriod): ReportPeriod {
  try {
    instant(period.startDate);
    instant(period.endDate);
    if (Date.parse(period.startDate) > Date.parse(period.endDate)) fail();
  } catch {
    throw new RestaurantApiError("The period of the report is not valid.", 400);
  }
  return { startDate: period.startDate, endDate: period.endDate };
}
export function reportDays(from: string, to: string): ReportPeriod {
  return validateReportPeriod({
    startDate: vietnamDay(from),
    endDate: vietnamDay(to, true),
  });
}
export function validateCsvPeriod(period: ReportPeriod) {
  validateReportPeriod(period);
  if (
    Date.parse(period.endDate) - Date.parse(period.startDate) + 1 >
    31 * 86400000
  )
    throw new RestaurantApiError("A CSV covers 31 days at most.", 400);
}
export function currentReportDays(now = Date.now()) {
  const day = new Date(now + 7 * 3600000).toISOString().slice(0, 10);
  return { from: `${day.slice(0, 8)}01`, to: day };
}
