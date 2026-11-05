import type { PageParams } from "./contracts";
import {
  decodeOrder,
  decodePage,
  decodeRestaurant,
  positiveId,
} from "./decoders";
import { RestaurantApiError } from "./errors";
import { invalidResponse } from "./errors";
import { RestaurantSession } from "./session";
import { decodeInboxPage } from "./notifications";
import { decodeVoid } from "./decoders";
import { validateStorePatch, type StorePatch } from "./store";
import {
  decodeFullReport,
  decodeRevenueReport,
  decodeOrderReport,
  decodeMenuReport,
  validateReportPeriod,
  type ReportPeriod,
} from "./reports";
import {
  decodeWallet,
  decodeLedger,
  ledgerParams,
  type LedgerParams,
} from "./wallet";
import {
  decodeOwnerReviews,
  decodeReview,
  decodeReviewPage,
  decodeReviewSummary,
  reviewPaging,
  reviewReply,
} from "./reviews";
import {
  decodeArray,
  decodeCategory,
  decodeDish,
  decodeMenuTree,
  type CategoryWrite,
  type DishCreate,
  type DishUpdate,
} from "./menu";

export function createRestaurantApi(session: RestaurantSession) {
  const validId = (id: number) => {
    if (!positiveId(id)) throw new RestaurantApiError("ID không hợp lệ.", 400);
    return id;
  };
  return {
    auth: session,
    reports: {
      full: (period: ReportPeriod, signal?: AbortSignal) =>
        session.request({
          method: "GET",
          path: "/api/v1/restaurants/reports/full",
          query: validateReportPeriod(period),
          signal,
          decode: decodeFullReport,
        }),
      revenue: (period: ReportPeriod, signal?: AbortSignal) =>
        session.request({
          method: "GET",
          path: "/api/v1/restaurants/reports/revenue",
          query: validateReportPeriod(period),
          signal,
          decode: decodeRevenueReport,
        }),
      orders: (period: ReportPeriod, signal?: AbortSignal) =>
        session.request({
          method: "GET",
          path: "/api/v1/restaurants/reports/orders",
          query: validateReportPeriod(period),
          signal,
          decode: decodeOrderReport,
        }),
      menu: (signal?: AbortSignal) =>
        session.request({
          method: "GET",
          path: "/api/v1/restaurants/reports/menu",
          signal,
          decode: decodeMenuReport,
        }),
    },
    wallet: {
      mine: async (signal?: AbortSignal) => {
        const userId = session.getSnapshot().user?.id;
        const wallet = await session.request({
          method: "GET",
          path: "/api/v1/wallets/my-wallet",
          signal,
          decode: decodeWallet,
        });
        if (wallet.userId !== userId) invalidResponse();
        return wallet;
      },
      transactions: async (params: LedgerParams = {}, signal?: AbortSignal) => {
        const userId = session.getSnapshot().user?.id;
        const page = await session.request({
          method: "GET",
          path: "/api/v1/wallet-transactions/my-transactions",
          query: { ...ledgerParams(params) },
          signal,
          decode: decodeLedger,
        });
        if (page.result.some((entry) => entry.wallet.user.id !== userId))
          invalidResponse();
        return page;
      },
    },
    reviews: {
      mine: (signal?: AbortSignal) =>
        session.request({
          method: "GET",
          path: "/api/v1/reviews/my-restaurant",
          signal,
          decode: decodeOwnerReviews,
        }),
      byRestaurant: async (
        restaurantId: number,
        page = 1,
        size = 20,
        signal?: AbortSignal,
      ) =>
        session.request({
          method: "GET",
          path: "/api/v1/reviews/target-id",
          query: {
            reviewTarget: "restaurant",
            targetId: validId(restaurantId),
            ...reviewPaging(page, size),
          },
          signal,
          decode: decodeReviewPage,
        }),
      detail: async (id: number, signal?: AbortSignal) =>
        session.request({
          method: "GET",
          path: `/api/v1/reviews/${validId(id)}`,
          signal,
          decode: decodeReview,
        }),
      summary: (signal?: AbortSignal) =>
        session.request({
          method: "GET",
          path: "/api/v1/restaurants/reports/reviews",
          signal,
          decode: decodeReviewSummary,
        }),
      reply: async (id: number, reply: string) =>
        session.request({
          method: "PUT",
          path: "/api/v1/reviews",
          body: { id: validId(id), reply: reviewReply(reply) },
          decode: decodeReview,
        }),
    },
    menu: {
      tree: async (restaurantId: number, signal?: AbortSignal) =>
        session.request({
          method: "GET",
          path: `/api/v1/restaurants/${validId(restaurantId)}/menu`,
          signal,
          decode: decodeMenuTree,
        }),
      categories: async (restaurantId: number, signal?: AbortSignal) =>
        session.request({
          method: "GET",
          path: `/api/v1/dish-categories/restaurant/${validId(restaurantId)}`,
          signal,
          decode: decodeArray(decodeCategory),
        }),
      dishes: async (restaurantId: number, signal?: AbortSignal) =>
        session.request({
          method: "GET",
          path: `/api/v1/dishes/restaurant/${validId(restaurantId)}`,
          signal,
          decode: decodeArray(decodeDish),
        }),
      dish: async (id: number, signal?: AbortSignal) =>
        session.request({
          method: "GET",
          path: `/api/v1/dishes/${validId(id)}`,
          signal,
          decode: decodeDish,
        }),
      createCategory: async (restaurantId: number, data: CategoryWrite) =>
        session.request({
          method: "POST",
          path: "/api/v1/dish-categories",
          body: {
            name: data.name,
            restaurant: { id: validId(restaurantId) },
            ...(data.displayOrder !== undefined
              ? { displayOrder: data.displayOrder }
              : {}),
          },
          decode: decodeCategory,
        }),
      updateCategory: async (
        restaurantId: number,
        id: number,
        data: CategoryWrite,
      ) =>
        session.request({
          method: "PUT",
          path: "/api/v1/dish-categories",
          body: {
            id: validId(id),
            name: data.name,
            restaurant: { id: validId(restaurantId) },
            ...(data.displayOrder !== undefined
              ? { displayOrder: data.displayOrder }
              : {}),
          },
          decode: decodeCategory,
        }),
      deleteCategory: async (id: number) =>
        session.request({
          method: "DELETE",
          path: `/api/v1/dish-categories/${validId(id)}`,
          decode: decodeVoid,
        }),
      createDish: (data: DishCreate) =>
        session.request({
          method: "POST",
          path: "/api/v1/dishes",
          body: data,
          decode: decodeDish,
        }),
      updateDish: (data: DishUpdate) =>
        session.request({
          method: "PUT",
          path: "/api/v1/dishes",
          body: data,
          decode: decodeDish,
        }),
      deleteDish: async (id: number) =>
        session.request({
          method: "DELETE",
          path: `/api/v1/dishes/${validId(id)}`,
          decode: decodeVoid,
        }),
    },
    notifications: {
      list: (beforeId?: number, size = 50, signal?: AbortSignal) =>
        session.request({
          method: "GET",
          path: "/api/v1/notifications",
          query: { beforeId, size },
          signal,
          decode: decodeInboxPage,
        }),
      markRead: async (id: number) =>
        session.request({
          method: "PUT",
          path: `/api/v1/notifications/${validId(id)}/read`,
          decode: decodeVoid,
        }),
      markAllRead: () =>
        session.request({
          method: "PUT",
          path: "/api/v1/notifications/read-all",
          decode: decodeVoid,
        }),
    },
    restaurant: {
      updateMine: async (patch: StorePatch) =>
        session.request({
          method: "PUT",
          path: "/api/v1/restaurants/my-restaurant",
          body: validateStorePatch(patch),
          decode: decodeRestaurant,
        }),
      getMine: (signal?: AbortSignal) =>
        session.request({
          method: "GET",
          path: "/api/v1/restaurants/my-restaurant",
          signal,
          decode: decodeRestaurant,
        }),
      setOpen: (open: boolean) =>
        session.request({
          method: "POST",
          path: `/api/v1/restaurants/${open ? "open" : "close"}`,
          body: {},
          decode: decodeRestaurant,
        }),
    },
    orders: {
      list: (params: PageParams = {}, signal?: AbortSignal) =>
        session.request({
          method: "GET",
          path: "/api/v1/orders/my-restaurant",
          query: { ...params },
          signal,
          decode: decodePage(decodeOrder),
        }),
      detail: async (id: number, signal?: AbortSignal) =>
        session.request({
          method: "GET",
          path: `/api/v1/orders/${validId(id)}`,
          signal,
          decode: decodeOrder,
        }),
      accept: async (id: number) =>
        session.request({
          method: "PATCH",
          path: `/api/v1/orders/${validId(id)}/restaurant/accept`,
          body: {},
          decode: decodeOrder,
        }),
      ready: async (id: number) =>
        session.request({
          method: "PATCH",
          path: `/api/v1/orders/${validId(id)}/restaurant/ready`,
          body: {},
          decode: decodeOrder,
        }),
      reject: async (id: number, reason: string) =>
        session.request({
          method: "PATCH",
          path: `/api/v1/orders/${validId(id)}/restaurant/reject`,
          query: { reason },
          body: {},
          decode: decodeOrder,
        }),
    },
  };
}
