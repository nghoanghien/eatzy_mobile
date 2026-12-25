import { z } from "@repo/lib/zod";
import { invalidResponse, RestaurantApiError } from "./errors";
import { vietnamDay } from "../../features/history/history";
const metric = z.number().finite().nullable();
const count = z.number().int().nonnegative();
const instant = z.string().datetime({ offset: true });
export const revenueRowSchema = z.object({
  date: z.string().refine((value) => {
    try {
      vietnamDay(value);
      return true;
    } catch {
      return false;
    }
  }),
  foodRevenue: metric,
  deliveryFee: metric,
  discountAmount: metric,
  commissionAmount: metric,
  netRevenue: metric,
  totalOrders: count,
});
export const orderReportSchema = z.object({
  id: z.string().regex(/^[1-9]\d*$/),
  orderCode: z.string(),
  customerName: z.string(),
  customerPhone: z.string(),
  orderTime: instant,
  deliveredTime: instant.nullable(),
  status: z.string(),
  paymentMethod: z.string(),
  paymentStatus: z.string(),
  subtotal: z.number().finite(),
  deliveryFee: z.number().finite(),
  discountAmount: z.number().finite(),
  totalAmount: z.number().finite(),
  itemsCount: count,
  cancellationReason: z.string().nullable().optional(),
});
export const fullReportSchema = z.object({
  totalRevenue: metric,
  netRevenue: metric,
  totalOrders: count,
  completedOrders: count,
  cancelledOrders: count,
  cancelRate: metric,
  averageOrderValue: metric,
  averageRating: metric,
  totalReviews: count,
  topPerformingDish: z.string().nullable(),
  revenueChart: z.array(revenueRowSchema),
  orderStatusBreakdown: z.array(
    z.object({ status: z.string(), count, percent: metric }),
  ),
});
const menuItem = z.object({
  dishId: z.string(),
  dishName: z.string(),
  categoryName: z.string(),
  imageUrl: z.string().nullable(),
  price: z.number().finite(),
  totalOrdered: count,
  totalRevenue: metric,
  averageRating: metric,
  reviewCount: count.nullable(),
  trend: z.string().nullable(),
  trendPercent: metric,
});
export const menuReportSchema = z.object({
  totalDishes: count,
  activeDishes: count,
  outOfStockDishes: count,
  topSellingDishes: z.array(menuItem),
  lowPerformingDishes: z.array(menuItem),
  categoryBreakdown: z.array(
    z.object({
      categoryId: z.string(),
      categoryName: z.string(),
      totalDishes: count,
      totalOrdered: count,
      totalRevenue: metric,
      percentOfTotal: metric,
    }),
  ),
});
export type RevenueRow = z.infer<typeof revenueRowSchema>;
export type ReportOrder = z.infer<typeof orderReportSchema>;
export type FullReport = z.infer<typeof fullReportSchema>;
export type MenuReport = z.infer<typeof menuReportSchema>;
export function schemaDecoder<T>(schema: z.ZodType<T>) {
  return (input: unknown): T => {
    const result = schema.safeParse(input);
    if (!result.success) return invalidResponse();
    return result.data;
  };
}
export const decodeFullReport = schemaDecoder(fullReportSchema);
export const decodeRevenueReport = schemaDecoder(z.array(revenueRowSchema));
export const decodeOrderReport = schemaDecoder(z.array(orderReportSchema));
export const decodeMenuReport = schemaDecoder(menuReportSchema);
export type ReportPeriod = { startDate: string; endDate: string };
export function validateReportPeriod(period: ReportPeriod): ReportPeriod {
  if (
    !instant.safeParse(period.startDate).success ||
    !instant.safeParse(period.endDate).success ||
    Date.parse(period.startDate) > Date.parse(period.endDate)
  )
    throw new RestaurantApiError("Khoảng thời gian báo cáo không hợp lệ.", 400);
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
    throw new RestaurantApiError("CSV giới hạn tối đa 31 ngày.", 400);
}
export function currentReportDays(now = Date.now()) {
  const day = new Date(now + 7 * 3600000).toISOString().slice(0, 10);
  return { from: `${day.slice(0, 8)}01`, to: day };
}
