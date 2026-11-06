import type { RestaurantOrderDto } from "../services/restaurant-api/contracts";
import type { DishDto } from "../services/restaurant-api/menu";
import type { ReviewDto } from "../services/restaurant-api/reviews";
import type {
  ReportOrder,
  RevenueRow,
  FullReport,
  MenuReport,
} from "../services/restaurant-api/reports";
import { validateReportPeriod } from "../services/restaurant-api/reports";
import { RestaurantApiError } from "../services/restaurant-api/errors";
import type { ParsedQuery } from "query-string";
const settled = (order: RestaurantOrderDto) =>
  order.orderStatus === "DELIVERED" && order.paymentStatus === "PAID";
const sum = (
  rows: RestaurantOrderDto[],
  field: "subtotal" | "totalAmount" | "deliveryFee",
) => rows.reduce((value, row) => value + row[field], 0);
const snapshotSum = (
  rows: RestaurantOrderDto[],
  field: "restaurantNetEarning" | "restaurantCommissionAmount",
): number | null =>
  rows.some((row) => row[field] == null)
    ? null
    : rows.reduce((value, row) => value + (row[field] ?? 0), 0);
const localDate = (iso: string) =>
  new Date(Date.parse(iso) + 7 * 3600000).toISOString().slice(0, 10);
export function reportOrders(orders: RestaurantOrderDto[]): ReportOrder[] {
  return [...orders]
    .sort(
      (a, b) =>
        Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id - a.id,
    )
    .map((row) => ({
      id: String(row.id),
      orderCode: `#${row.id}`,
      customerName: row.customer.name,
      customerPhone: row.customer.phoneNumber ?? "",
      orderTime: row.createdAt,
      deliveredTime: row.deliveredAt ?? null,
      status: row.orderStatus,
      paymentMethod: row.paymentMethod,
      paymentStatus: row.paymentStatus,
      subtotal: row.subtotal,
      deliveryFee: row.deliveryFee,
      discountAmount: row.discountAmount ?? 0,
      totalAmount: row.totalAmount,
      itemsCount: row.orderItems.reduce(
        (value, item) => value + item.quantity,
        0,
      ),
      cancellationReason: row.cancellationReason ?? null,
    }));
}
export function reportRevenue(orders: RestaurantOrderDto[]): RevenueRow[] {
  const days = [
    ...new Set(orders.map((row) => localDate(row.createdAt))),
  ].sort();
  return days.map((date) => {
    const created = orders.filter((row) => localDate(row.createdAt) === date),
      paid = created.filter(settled);
    return {
      date,
      foodRevenue: sum(paid, "subtotal"),
      deliveryFee: sum(paid, "deliveryFee"),
      discountAmount: paid.reduce(
        (value, row) => value + (row.discountAmount ?? 0),
        0,
      ),
      commissionAmount: snapshotSum(paid, "restaurantCommissionAmount"),
      netRevenue: snapshotSum(paid, "restaurantNetEarning"),
      totalOrders: created.length,
    };
  });
}
export function reportFull(
  orders: RestaurantOrderDto[],
  reviews: ReviewDto[],
): FullReport {
  const paid = orders.filter(settled),
    completed = orders.filter((row) => row.orderStatus === "DELIVERED").length;
  const cancelled = orders.filter((row) =>
    ["CANCELLED", "REJECTED"].includes(row.orderStatus),
  ).length;
  const dishes = new Map<string, number>();
  paid.forEach((order) =>
    order.orderItems.forEach((item) =>
      dishes.set(
        item.dish.name,
        (dishes.get(item.dish.name) ?? 0) + item.quantity,
      ),
    ),
  );
  return {
    totalRevenue: sum(paid, "totalAmount"),
    netRevenue: snapshotSum(paid, "restaurantNetEarning"),
    totalOrders: orders.length,
    completedOrders: completed,
    cancelledOrders: cancelled,
    cancelRate: orders.length ? (cancelled * 100) / orders.length : 0,
    averageOrderValue: paid.length
      ? sum(paid, "totalAmount") / paid.length
      : null,
    averageRating: reviews.length
      ? reviews.reduce((value, review) => value + review.rating, 0) /
        reviews.length
      : null,
    totalReviews: reviews.length,
    topPerformingDish: [...dishes].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
    revenueChart: reportRevenue(orders),
    orderStatusBreakdown: [
      ...new Set(orders.map((row) => row.orderStatus)),
    ].map((status) => {
      const count = orders.filter((row) => row.orderStatus === status).length;
      return { status, count, percent: (count * 100) / orders.length };
    }),
  };
}
export function reportMenu(
  orders: RestaurantOrderDto[],
  dishes: DishDto[],
): MenuReport {
  const items = new Map<string, MenuReport["topSellingDishes"][number]>();
  for (const dish of dishes)
    items.set(String(dish.id), {
      dishId: String(dish.id),
      dishName: dish.name,
      categoryName: dish.category?.name ?? "Chưa phân loại",
      imageUrl: dish.imageUrl ?? null,
      price: dish.price,
      totalOrdered: 0,
      totalRevenue: 0,
      averageRating: null,
      reviewCount: null,
      trend: null,
      trendPercent: null,
    });
  for (const order of orders.filter(settled))
    for (const item of order.orderItems) {
      const id = String(item.dish.id);
      const row = items.get(id) ?? {
        dishId: id,
        dishName: item.dish.name,
        categoryName: "Chưa phân loại",
        imageUrl: null,
        price: item.priceAtPurchase,
        totalOrdered: 0,
        totalRevenue: 0,
        averageRating: null,
        reviewCount: null,
        trend: null,
        trendPercent: null,
      };
      row.totalOrdered += item.quantity;
      row.totalRevenue =
        (row.totalRevenue ?? 0) + item.priceAtPurchase * item.quantity;
      items.set(id, row);
    }
  const rows = [...items.values()],
    total = rows.reduce((value, row) => value + (row.totalRevenue ?? 0), 0);
  const categories = [...new Set(rows.map((row) => row.categoryName))];
  return {
    totalDishes: dishes.length,
    activeDishes: dishes.filter((row) => row.availabilityQuantity > 0).length,
    outOfStockDishes: dishes.filter((row) => row.availabilityQuantity === 0)
      .length,
    topSellingDishes: rows
      .filter((row) => row.totalOrdered > 0)
      .sort(
        (a, b) =>
          b.totalOrdered - a.totalOrdered || a.dishId.localeCompare(b.dishId),
      )
      .slice(0, 10),
    lowPerformingDishes: [...rows]
      .sort(
        (a, b) =>
          a.totalOrdered - b.totalOrdered || a.dishId.localeCompare(b.dishId),
      )
      .slice(0, 10),
    categoryBreakdown: categories.map((categoryName, index) => {
      const categoryRows = rows.filter(
          (row) => row.categoryName === categoryName,
        ),
        revenue = categoryRows.reduce(
          (value, row) => value + (row.totalRevenue ?? 0),
          0,
        );
      return {
        categoryId: String(index + 1),
        categoryName,
        totalDishes: dishes.filter(
          (dish) => (dish.category?.name ?? "Chưa phân loại") === categoryName,
        ).length,
        totalOrdered: categoryRows.reduce(
          (value, row) => value + row.totalOrdered,
          0,
        ),
        totalRevenue: revenue,
        percentOfTotal: total ? (revenue * 100) / total : 0,
      };
    }),
  };
}
export function scopedReportOrders(
  orders: RestaurantOrderDto[],
  query: ParsedQuery,
) {
  if (
    Object.keys(query).some((key) => !["startDate", "endDate"].includes(key)) ||
    typeof query.startDate !== "string" ||
    typeof query.endDate !== "string"
  )
    throw new RestaurantApiError("Khoảng báo cáo không hợp lệ.", 400);
  const period = validateReportPeriod({
    startDate: query.startDate,
    endDate: query.endDate,
  });
  return orders.filter(
    (order) =>
      Date.parse(order.createdAt) >= Date.parse(period.startDate) &&
      Date.parse(order.createdAt) <= Date.parse(period.endDate),
  );
}
