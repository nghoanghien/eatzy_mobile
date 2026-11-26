import type { HttpRequest, Transport } from "@repo/types/restaurant-contract/contracts";
import { isRecord } from "@repo/types/restaurant-contract/errors";

/*
 * The server leaves fields empty and gives some of them another shape than the contract of this app, which is strict.
 * Everything that differs is put right here, so that no screen has to know about it.
 */
type Row = Record<string, unknown>;

/** Without the fields that have no value. */
function withoutNulls(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withoutNulls);
  if (!isRecord(value)) return value ?? undefined;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([, field]) => field !== null)
      .map(([key, field]) => [key, withoutNulls(field)]),
  );
}

const rowOf = (value: unknown): Row => (isRecord(value) ? value : {});
const rowsOf = (value: unknown, change: (row: Row) => Row): Row[] =>
  Array.isArray(value) ? value.map((row) => change(rowOf(row))) : [];
const paged = (change: (row: Row) => Row) => (page: Row) => ({ ...page, result: rowsOf(page.result, change) });
const texts = (row: Row, ...keys: string[]) => Object.fromEntries(keys.map((key) => [key, String(row[key] ?? "")]));
const numbers = (row: Row, ...keys: string[]) => Object.fromEntries(keys.map((key) => [key, row[key] ?? 0]));

const restaurant = (row: Row) => ({
  ...row,
  ...texts(row, "slug", "address"),
  restaurantTypes: Array.isArray(row.restaurantTypes) ? row.restaurantTypes[0] : row.restaurantTypes,
});

const dish = (row: Row): Row => ({
  ...row,
  ...texts(row, "description", "imageUrl"),
  ...numbers(row, "price", "availabilityQuantity"),
  menuOptionGroups: rowsOf(row.menuOptionGroups, (group) => ({
    ...group,
    ...texts(group, "name"),
    menuOptions: rowsOf(group.menuOptions, (option) => ({ ...option, ...numbers(option, "priceAdjustment") })),
  })),
});
const menu = (row: Row) => ({
  ...row,
  dishes: rowsOf(row.dishes, (category) => ({ ...category, dishes: rowsOf(category.dishes, dish) })),
});

const wallet = ({ userId, ...row }: Row) => ({
  ...row,
  ...numbers(row, "balance"),
  user: { ...rowOf(row.user), id: rowOf(row.user).id ?? userId, ...texts(rowOf(row.user), "email", "name") },
});
const transaction = (row: Row) => {
  const owner = rowOf(rowOf(row.wallet).user);
  return {
    ...row,
    ...texts(row, "description", "transactionType", "status"),
    ...numbers(row, "amount", "balanceAfter"),
    wallet: { ...rowOf(row.wallet), user: { ...owner, ...texts(owner, "name") } },
    order: rowOf(row.order).id ? row.order : null,
    createdAt: row.createdAt ?? row.transactionDate,
    transactionDate: row.transactionDate ?? row.createdAt,
  };
};

const review = (row: Row) => ({
  ...row,
  ...texts(row, "comment", "targetName"),
  customer: { ...rowOf(row.customer), name: rowOf(row.customer).name ?? "Customer" },
  reply: row.reply ?? null,
});

const fullReport = (row: Row) => ({
  ...row,
  ...texts(row, "topPerformingDish"),
  ...numbers(row, "totalRevenue", "netRevenue", "cancelRate", "averageOrderValue", "averageRating"),
  ...numbers(row, "totalOrders", "completedOrders", "cancelledOrders", "totalReviews"),
  revenueChart: rowsOf(row.revenueChart, revenueRow),
  orderStatusBreakdown: rowsOf(row.orderStatusBreakdown, (item) => item),
});
const revenueRow = (row: Row) => ({
  ...row,
  ...numbers(row, "foodRevenue", "deliveryFee", "discountAmount", "commissionAmount", "netRevenue", "totalOrders"),
});
const reportOrder = (row: Row) => ({
  ...row,
  ...texts(row, "id", "orderCode", "customerName", "customerPhone", "status", "paymentMethod", "paymentStatus"),
  ...numbers(row, "subtotal", "deliveryFee", "discountAmount", "totalAmount", "itemsCount"),
  deliveredTime: row.deliveredTime ?? null,
});
const reportDish = (row: Row) => ({
  ...row,
  ...texts(row, "dishId", "dishName", "categoryName", "imageUrl"),
  ...numbers(row, "price", "totalOrdered", "totalRevenue", "averageRating", "reviewCount"),
  trend: row.trend ?? null,
  trendPercent: row.trendPercent ?? null,
});
const menuReport = (row: Row) => ({
  ...row,
  topSellingDishes: rowsOf(row.topSellingDishes, reportDish),
  lowPerformingDishes: rowsOf(row.lowPerformingDishes, reportDish),
  categoryBreakdown: rowsOf(row.categoryBreakdown, (item) => ({
    ...item,
    ...texts(item, "categoryId", "categoryName"),
    ...numbers(item, "totalDishes", "totalOrdered", "totalRevenue", "percentOfTotal"),
  })),
});
const reviewReport = (row: Row) => ({
  ...row,
  ...numbers(row, "averageRating", "totalReviews", "responseRate"),
  averageResponseTime: row.averageResponseTime ?? null,
  ratingDistribution: numbers(rowOf(row.ratingDistribution), "oneStar", "twoStar", "threeStar", "fourStar", "fiveStar"),
  recentReviews: rowsOf(row.recentReviews, (item) => ({
    ...item,
    ...texts(item, "id", "orderId", "orderCode", "customerName", "comment", "createdAt"),
    reply: item.reply ?? null,
    dishNames: item.dishNames ?? [],
  })),
});

const order = (row: Row) => ({
  ...row,
  ...texts(row, "deliveryAddress", "paymentMethod", "paymentStatus"),
  ...numbers(row, "deliveryLatitude", "deliveryLongitude", "subtotal", "deliveryFee", "totalAmount"),
  customer: { ...rowOf(row.customer), name: rowOf(row.customer).name ?? "Customer" },
  restaurant: { ...rowOf(row.restaurant), ...texts(rowOf(row.restaurant), "name") },
  driver: rowOf(row.driver).id ? { ...rowOf(row.driver), name: rowOf(row.driver).name ?? "Driver" } : undefined,
  orderItems: rowsOf(row.orderItems, (item) => ({
    ...item,
    ...numbers(item, "priceAtPurchase"),
    dish: { ...rowOf(item.dish), ...texts(rowOf(item.dish), "name"), ...numbers(rowOf(item.dish), "price") },
    orderItemOptions: rowsOf(item.orderItemOptions, (option) => ({
      ...option,
      menuOption: {
        ...rowOf(option.menuOption),
        ...texts(rowOf(option.menuOption), "name"),
        ...numbers(rowOf(option.menuOption), "priceAdjustment"),
      },
    })),
  })),
});

const inbox = (page: Row) => ({
  ...page,
  nextBeforeId: page.nextBeforeId ?? null,
  items: rowsOf(page.items, (item) => {
    const news = rowOf(item.notification);
    return {
      ...item,
      readAt: item.readAt ?? null,
      notification: {
        ...news,
        ...texts(news, "type", "message", "destination"),
        timestamp: typeof news.timestamp === "string" ? news.timestamp : item.createdAt,
      },
    };
  }),
});

const ANSWERS: [path: RegExp, change: (row: Row) => Row][] = [
  [/^restaurants\/my-restaurant$/, restaurant],
  [/^restaurants\/(my-restaurant|\d+)\/menu$/, menu],
  [/^dishes(\/.+)?$/, dish],
  [/^wallets\/my-wallet$/, wallet],
  [/^wallet-transactions\/my-transactions$/, paged(transaction)],
  [/^reviews\/my-restaurant$/, paged(review)],
  [/^reviews(\/\d+)?$/, review],
  [/^restaurants\/reports\/full$/, fullReport],
  [/^restaurants\/reports\/revenue$/, revenueRow],
  [/^restaurants\/reports\/orders$/, reportOrder],
  [/^restaurants\/reports\/menu$/, menuReport],
  [/^restaurants\/reports\/reviews$/, reviewReport],
  [/^orders\/my-restaurant$/, paged(order)],
  [/^orders\/\d+(\/restaurant\/\w+)?$/, order],
  [/^notifications$/, inbox],
];

/** What the server answered, as the contract of this app has it. */
export function answerFromServer(path: string, data: unknown): unknown {
  const clean = withoutNulls(data);
  const change = ANSWERS.find(([pattern]) => pattern.test(path.replace("/api/v1/", "")))?.[1];
  if (!change) return clean;
  return Array.isArray(clean) ? rowsOf(clean, change) : isRecord(clean) ? change(clean) : clean;
}

/** What this app asks, as the server wants it. */
export function requestToServer(request: HttpRequest): HttpRequest {
  const { method, path } = request;
  if (method === "PATCH" && path.endsWith("/restaurant/reject"))
    return { ...request, query: { reason: String(rowOf(request.body).cancellationReason ?? "") || undefined } };
  // Without these it sends the oldest twenty
  if (method === "GET" && path === "/api/v1/reviews/my-restaurant")
    return { ...request, query: { ...request.query, size: 100, sort: "createdAt,desc" } };
  // It gives the id itself
  if (method === "POST" && path === "/api/v1/dish-categories")
    return { ...request, body: { ...rowOf(request.body), id: undefined } };
  return request;
}

export const forServer = (transport: Transport): Transport => ({
  ...transport,
  async send(request) {
    const response = await transport.send(requestToServer(request));
    const { body, status } = response;
    if (status < 200 || status >= 300 || !isRecord(body) || !("data" in body)) return response;
    return { ...response, body: { ...body, data: answerFromServer(request.path, body.data) } };
  },
});
