import assert from "node:assert/strict";
import test from "node:test";
import { createRestaurantApi, forServer, RestaurantSession } from "@repo/api/restaurant";
import type { HttpRequest } from "../contracts";

// Answers as the server writes them: empty fields are `null`, ids are numbers
const at = "2026-12-27T03:00:00.123456Z";
const order = {
  id: 9,
  customer: { id: 4, name: null, email: null, phoneNumber: null },
  restaurant: { id: 1, name: "Cơm Tấm", slug: null, address: null, imageUrl: null, latitude: null, longitude: null },
  driver: null,
  vouchers: null,
  orderStatus: "PENDING",
  deliveryAddress: "KTX khu B",
  deliveryLatitude: 10.88,
  deliveryLongitude: 106.78,
  distance: null,
  specialInstructions: null,
  subtotal: 50000,
  restaurantCommissionAmount: null,
  restaurantNetEarning: null,
  deliveryFee: 15000,
  driverCommissionAmount: null,
  driverNetEarning: null,
  discountAmount: null,
  totalAmount: 65000,
  paymentMethod: "COD",
  paymentStatus: "UNPAID",
  workflowStatus: null,
  cancellationReason: null,
  createdAt: at,
  preparingAt: null,
  assignedAt: null,
  driverOfferExpiresAt: null,
  deliveredAt: null,
  totalTripDuration: null,
  vnpayPaymentUrl: null,
  orderItems: [
    { id: 1, dish: { id: 2, name: "Sườn", price: 50000 }, quantity: 1, priceAtPurchase: 50000, orderItemOptions: null },
  ],
};
const dish = {
  id: 2,
  name: "Sườn",
  description: null,
  price: 50000,
  availabilityQuantity: 0,
  imageUrl: null,
  menuOptionGroupCount: 1,
  menuOptionGroups: [
    {
      id: 3,
      name: "Size",
      minChoices: null,
      maxChoices: null,
      menuOptions: [{ id: 4, name: "Lớn", priceAdjustment: 5000, available: false }],
    },
  ],
};
const review = {
  id: 5,
  reviewTarget: "restaurant",
  targetName: null,
  rating: 4,
  comment: null,
  reply: null,
  createdAt: at,
  order: { id: 9 },
  customer: { id: 4, name: null },
};
const meta = { page: 1, pageSize: 20, pages: 1, total: 1 };
const answers: Record<string, unknown> = {
  "auth/login": { access_token: "t", user: { id: 7, email: "a@b.c", name: "A", role: { id: 2, name: "RESTAURANT" } } },
  "restaurants/my-restaurant": {
    id: 1,
    ownerId: 7,
    name: "Cơm Tấm",
    slug: "com-tam",
    address: "Thủ Đức",
    status: "OPEN",
    schedule: null,
    avatarUrl: null,
    distance: null,
    restaurantTypes: [{ id: 1, name: "Cơm" }],
    typeScore: null,
  },
  "restaurants/open": null,
  "restaurants/my-restaurant/menu": { id: 1, name: "Cơm Tấm", dishes: [{ id: 6, name: "Món chính", dishes: [dish] }] },
  "dishes/restaurant/1": [dish],
  "dishes/2": dish,
  "wallets/my-wallet": { id: 3, userId: 7, balance: 1000 },
  "wallet-transactions/my-transactions": {
    meta,
    result: [
      {
        id: 1,
        wallet: { id: 3, user: { id: 7, name: null } },
        order: null,
        amount: -5000,
        transactionType: "PAYMENT",
        description: null,
        status: "SUCCESS",
        balanceAfter: null,
        createdAt: at,
        transactionDate: null,
      },
    ],
  },
  "reviews/my-restaurant": { meta, result: [review] },
  "reviews/5": review,
  "restaurants/reports/full": {
    totalRevenue: 0,
    netRevenue: 0,
    totalOrders: 0,
    completedOrders: 0,
    cancelledOrders: 0,
    cancelRate: 0,
    averageOrderValue: 0,
    averageRating: 0,
    totalReviews: 0,
    topPerformingDish: null,
    revenueChart: [
      {
        date: "2026-12-27",
        foodRevenue: 0,
        deliveryFee: 0,
        discountAmount: 0,
        commissionAmount: 0,
        netRevenue: 0,
        totalOrders: 0,
      },
    ],
    orderStatusBreakdown: [],
  },
  "restaurants/reports/orders": [
    {
      id: 9,
      orderCode: "EZ9",
      customerName: null,
      customerPhone: null,
      orderTime: at,
      deliveredTime: null,
      status: "PENDING",
      paymentMethod: "COD",
      paymentStatus: "UNPAID",
      subtotal: 50000,
      deliveryFee: 15000,
      discountAmount: null,
      totalAmount: 65000,
      itemsCount: 1,
      cancellationReason: null,
    },
  ],
  "restaurants/reports/menu": {
    totalDishes: 1,
    activeDishes: 0,
    outOfStockDishes: 1,
    topSellingDishes: [
      {
        dishId: 2,
        dishName: "Sườn",
        categoryId: null,
        categoryName: "Không phân loại",
        imageUrl: null,
        price: 50000,
        totalOrdered: 0,
        totalRevenue: 0,
        averageRating: null,
        reviewCount: null,
        trend: null,
        trendPercent: null,
      },
    ],
    lowPerformingDishes: [],
    categoryBreakdown: [
      { categoryId: null, categoryName: "X", totalDishes: 1, totalOrdered: 0, totalRevenue: 0, percentOfTotal: 0 },
    ],
  },
  "restaurants/reports/reviews": {
    averageRating: 4,
    totalReviews: 1,
    ratingDistribution: { oneStar: 0, twoStar: 0, threeStar: 0, fourStar: 1, fiveStar: 0 },
    recentReviews: [
      {
        id: 5,
        orderId: 9,
        orderCode: "EZ9",
        customerName: null,
        rating: 4,
        comment: null,
        reply: null,
        dishNames: [],
        createdAt: at,
      },
    ],
    responseRate: 0,
    averageResponseTime: null,
  },
  "orders/my-restaurant": { meta, result: [order] },
  "orders/9/restaurant/reject": { ...order, orderStatus: "REJECTED" },
  "dish-categories": { id: 6, name: "Món chính", slug: null, displayOrder: null, restaurant: { id: 1 } },
  notifications: {
    items: [
      {
        id: 8,
        notification: {
          notificationId: 8,
          type: "NEW_ORDER",
          message: "Đơn mới",
          orderId: 9,
          title: null,
          timestamp: at,
        },
        createdAt: at,
        readAt: null,
      },
    ],
    nextBeforeId: null,
    hasMore: false,
  },
};

async function setup() {
  const sent: HttpRequest[] = [];
  const session = new RestaurantSession(
    forServer({
      send: async (request) => {
        sent.push(request);
        const path = request.path.replace("/api/v1/", "");
        assert.ok(path in answers, path);
        return { status: 200, headers: {}, body: { statusCode: 200, error: null, message: "OK", data: answers[path] } };
      },
    }),
  );
  await session.login({ username: "a@b.c", password: "synthetic" });
  return { api: createRestaurantApi(session), sent };
}
const period = { startDate: "2026-12-01T00:00:00Z", endDate: "2026-12-27T00:00:00Z" };

test("every answer of the server passes the contract of this app", async () => {
  const { api } = await setup();
  assert.deepEqual((await api.restaurant.getMine()).restaurantTypes, { id: 1, name: "Cơm" });
  assert.equal(await api.restaurant.setOpen(true), undefined);
  const [category] = (await api.menu.mine()).dishes;
  assert.equal(category?.dishes[0]?.menuOptionGroups?.[0]?.menuOptions[0]?.available, false);
  assert.equal((await api.menu.dishes(1))[0]?.imageUrl, "");
  assert.equal((await api.menu.dish(2)).menuOptionGroups?.[0]?.minChoices, undefined);
  assert.equal((await api.wallet.mine()).user.id, 7);
  assert.equal((await api.wallet.transactions()).result[0]?.transactionDate, at);
  assert.equal((await api.reviews.mine()).result[0]?.reply, null);
  assert.equal((await api.reviews.detail(5)).comment, "");
  assert.equal((await api.reviews.summary()).averageResponseTime, null);
  assert.equal((await api.reports.full(period)).topPerformingDish, "");
  assert.equal((await api.reports.orders(period))[0]?.id, "9");
  assert.equal((await api.reports.menu()).topSellingDishes[0]?.trendPercent, null);
  assert.equal((await api.orders.list()).result[0]?.driver, undefined);
  assert.equal((await api.notifications.list()).items[0]?.readAt, null);
});

test("requests have the words of the server", async () => {
  const { api, sent } = await setup();
  await api.orders.reject(9, "Hết món");
  assert.deepEqual(sent.at(-1)?.query, { reason: "Hết món" });
  await api.reviews.mine();
  assert.deepEqual(sent.at(-1)?.query, { size: 100, sort: "createdAt,desc" });
  await api.menu.createCategory(1, { name: "Món chính" });
  assert.equal((sent.at(-1)?.body as { id?: number }).id, undefined);
  await api.wallet.transactions({ search: "100%_", transactionId: 7 });
  assert.equal(sent.at(-1)?.query?.search, "100%_");
  assert.equal(sent.at(-1)?.query?.transactionId, 7);
});
