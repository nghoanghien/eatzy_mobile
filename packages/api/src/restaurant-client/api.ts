import type { Decoder, PageParams } from "@repo/types/restaurant-contract/contracts";
import {
  decodeOrder,
  decodePage,
  decodeRestaurant,
  decodeRestaurantMutation,
  decodeStoreTypes,
  positiveId,
} from "@repo/types/restaurant-contract/decoders";
import { RestaurantApiError } from "@repo/types/restaurant-contract/errors";
import { invalidResponse } from "@repo/types/restaurant-contract/errors";
import { RestaurantSession } from "./session";
import { decodeInboxPage } from "@repo/types/restaurant-contract/notifications";
import { decodeVoid } from "@repo/types/restaurant-contract/decoders";
import {
  applicationToWire,
  validateStorePatch,
  type StoreApplication,
  type StorePatch,
} from "@repo/types/restaurant-contract/store";
import {
  decodeFullReport,
  decodeRevenueReport,
  decodeOrderReport,
  decodeMenuReport,
  validateReportPeriod,
  type ReportPeriod,
} from "@repo/types/restaurant-contract/reports";
import {
  decodeWallet,
  decodeLedger,
  ledgerParams,
  type LedgerParams,
} from "@repo/types/restaurant-contract/wallet";
import {
  decodeOwnerReviews,
  decodeReview,
  decodeReviewPage,
  decodeReviewSummary,
  reviewPaging,
  reviewReply,
} from "@repo/types/restaurant-contract/reviews";
import {
  decodeAdvisorStatus,
  decodeBriefing,
  decodeChatAnswer,
  decodeStoredAdvice,
  question,
  type ChatMode,
  type Decision,
} from "@repo/types/restaurant-contract/advisor";
import {
  checked,
  closureSchema,
  decodeClosure,
  decodeClosures,
  decodeDishOps,
  decodeDishOpsList,
  decodeIngredient,
  decodeIngredients,
  decodeOpeningHours,
  decodeRecipes,
  decodeShifts,
  decodeStocks,
  decodeSupplier,
  decodeSuppliers,
  decodeVariances,
  dishOpsSchema,
  ingredientSchema,
  openingHoursSchema,
  recipeSchema,
  shiftsSchema,
  stockMoveSchema,
  supplierSchema,
  type Closure,
  type DishOpsPatch,
  type IngredientWrite,
  type OpeningHours,
  type RecipeLineWrite,
  type StaffShift,
  type StockMove,
  type StockMoveWrite,
  type SupplierWrite,
} from "@repo/types/restaurant-contract/ops";
import {
  decodeStaff,
  decodeStaffMember,
  decodeStoreAccess,
  newStaffSchema,
  staffChangeSchema,
  type NewStaff,
  type StaffChange,
  type StoreAccess,
} from "@repo/types/restaurant-contract/staff";
import {
  decodeArray,
  decodeCategory,
  decodeDish,
  decodeMenuTree,
  dishWriteToWire,
  type CategoryWrite,
  type DishCreate,
  type DishUpdate,
} from "@repo/types/restaurant-contract/menu";

const ADVISOR = "/api/v1/ai/advisor";
/** The advisor writes Vietnamese unless it is asked for English. */
const IN_ENGLISH = { lang: "en" };
const OPS = "/api/v1/restaurants/my";
/** A photo over a slow connection. */
const UPLOAD_MS = 90_000;
/** The first briefing of a day is written while the app waits. */
const BRIEFING_MS = 60_000;
/** Several experts can be asked one after the other. */
const ANSWER_MS = 120_000;

export function createRestaurantApi(session: RestaurantSession) {
  const read = <T>(path: string, decode: Decoder<T>, signal?: AbortSignal, query?: Record<string, string>) =>
    session.request({ method: "GET", path: `${OPS}${path}`, query, signal, decode });
  const validId = (id: number) => {
    if (!positiveId(id)) throw new RestaurantApiError("This id is not valid.", 400);
    return id;
  };
  return {
    capabilities: { inbox: true, ownerReviewPaging: false } as const,
    auth: session,
    files: {
      /** Gives back the address of the picture on the server. */
      upload: (
        file: { uri: string; name: string; type: string },
        folder: string,
      ) =>
        session.request({
          method: "POST",
          path: "/api/v1/files",
          body: { file, folder },
          isForm: true,
          timeoutMs: UPLOAD_MS,
          decode: (value) => {
            if (
              !value ||
              typeof value !== "object" ||
              !("fileName" in value) ||
              typeof value.fileName !== "string"
            )
              invalidResponse();
            return value.fileName;
          },
        }),
    },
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
        if (wallet.user.id !== userId) invalidResponse();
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
      mine: (signal?: AbortSignal, page = 1) =>
        session.request({
          method: "GET",
          path: "/api/v1/reviews/my-restaurant",
          query: page > 1 ? { page } : undefined,
          signal,
          decode: decodeOwnerReviews,
        }),
      byRestaurant: async (
        restaurantId: number,
        page = 1,
        size = 20,
        signal?: AbortSignal,
      ) => {
        validId(restaurantId);
        reviewPaging(page, size);
        if (page !== 1)
          throw new RestaurantApiError(
            "Reviews come in one page only.",
            400,
          );
        const owner = await session.request({
          method: "GET",
          path: "/api/v1/restaurants/my-restaurant",
          signal,
          decode: decodeRestaurant,
        });
        if (owner.id !== restaurantId)
          throw new RestaurantApiError("This store belongs to someone else.", 403);
        const result = await session.request({
          method: "GET",
          path: "/api/v1/reviews/my-restaurant",
          signal,
          decode: decodeOwnerReviews,
        });
        return {
          ...result,
          meta: {
            ...result.meta,
            pageSize: result.meta.pageSize ?? result.result.length,
          },
        };
      },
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
      /** `isAssisted`: the advisor wrote the first draft. */
      reply: async (id: number, reply: string, isAssisted = false) =>
        session.request({
          method: "PUT",
          path: "/api/v1/reviews",
          body: {
            id: validId(id),
            reply: reviewReply(reply),
            ...(isAssisted ? { replySource: "AI_ASSISTED" } : {}),
          },
          decode: decodeReview,
        }),
    },
    menu: {
      mine: (signal?: AbortSignal) =>
        session.request({
          method: "GET",
          path: "/api/v1/restaurants/my-restaurant/menu",
          signal,
          decode: decodeMenuTree,
        }),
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
            id: 0,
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
          body: dishWriteToWire(data),
          decode: decodeDish,
        }),
      updateDish: (data: DishUpdate) =>
        session.request({
          method: "PUT",
          path: "/api/v1/dishes",
          body: dishWriteToWire(data),
          decode: decodeDish,
        }),
      /** How many are left. Everybody at the store may say so, also who cannot change the dish itself. */
      setAvailability: async (id: number, quantity: number) =>
        session.request({
          method: "PUT",
          path: `/api/v1/dishes/${validId(id)}/availability`,
          body: { quantity },
          decode: decodeDish,
        }),
      deleteDish: async (id: number) =>
        session.request({
          method: "DELETE",
          path: `/api/v1/dishes/${validId(id)}`,
          decode: decodeVoid,
        }),
    },
    advisor: {
      status: (signal?: AbortSignal) =>
        session.request({
          method: "GET",
          path: `${ADVISOR}/status`,
          isPlain: true,
          signal,
          decode: decodeAdvisorStatus,
        }),
      briefing: (isFresh = false, signal?: AbortSignal) =>
        session.request({
          method: "GET",
          path: `${ADVISOR}/briefing`,
          query: isFresh ? { ...IN_ENGLISH, refresh: "true" } : IN_ENGLISH,
          isPlain: true,
          timeoutMs: BRIEFING_MS,
          signal,
          decode: decodeBriefing,
        }),
      /** What the briefings advised, with the numbers a decision is sent for. */
      stored: (signal?: AbortSignal) =>
        session.request({
          method: "GET",
          path: `${ADVISOR}/actions`,
          isPlain: true,
          signal,
          decode: decodeStoredAdvice,
        }),
      decide: async (id: number, status: Decision) =>
        session.request({
          method: "POST",
          path: `${ADVISOR}/actions/${validId(id)}/decision`,
          body: { status },
          isPlain: true,
          decode: () => undefined,
        }),
      ask: async (message: string, mode: ChatMode, signal?: AbortSignal) =>
        session.request({
          method: "POST",
          path: `${ADVISOR}/chat${mode === "rule" ? "" : "/llm"}`,
          query: IN_ENGLISH,
          body: { message: question(message), ...(mode === "rule" ? {} : { mode }) },
          isPlain: true,
          timeoutMs: mode === "rule" ? undefined : ANSWER_MS,
          signal,
          decode: decodeChatAnswer,
        }),
    },
    ops: {
      ingredients: (signal?: AbortSignal) => read("/inventory/ingredients", decodeIngredients, signal),
      saveIngredient: async (data: IngredientWrite) =>
        session.request({
          method: "POST",
          path: `${OPS}/inventory/ingredients`,
          body: checked(ingredientSchema, data),
          decode: decodeIngredient,
        }),
      stock: (signal?: AbortSignal) => read("/inventory/stock", decodeStocks, signal),
      moveStock: async (move: StockMove, data: StockMoveWrite) =>
        session.request({
          method: "POST",
          path: `${OPS}/inventory/${move}`,
          body: checked(stockMoveSchema(move), data),
          decode: () => undefined,
        }),
      /** What was counted against what should be there. Both days with their time zone. */
      variance: (from: string, to: string, signal?: AbortSignal) =>
        read("/inventory/variance", decodeVariances, signal, { from, to }),
      suppliers: (signal?: AbortSignal) => read("/inventory/suppliers", decodeSuppliers, signal),
      saveSupplier: async (data: SupplierWrite) =>
        session.request({
          method: "POST",
          path: `${OPS}/inventory/suppliers`,
          body: checked(supplierSchema, data),
          decode: decodeSupplier,
        }),
      recipes: (signal?: AbortSignal) => read("/inventory/bom", decodeRecipes, signal),
      saveRecipe: async (dishId: number, lines: RecipeLineWrite[]) =>
        session.request({
          method: "PUT",
          path: `${OPS}/inventory/bom/${validId(dishId)}`,
          body: checked(recipeSchema, lines),
          decode: decodeRecipes,
        }),
      dishes: (signal?: AbortSignal) => read("/dish-ops", decodeDishOpsList, signal),
      saveDish: async (dishId: number, patch: DishOpsPatch) =>
        session.request({
          method: "PUT",
          path: `${OPS}/dish-ops/${validId(dishId)}`,
          body: checked(dishOpsSchema, patch),
          decode: decodeDishOps,
        }),
      shifts: (signal?: AbortSignal) => read("/shifts", decodeShifts, signal),
      /** Takes the place of all shifts of the week. */
      saveShifts: async (shifts: StaffShift[]) =>
        session.request({
          method: "PUT",
          path: `${OPS}/shifts`,
          body: checked(shiftsSchema, shifts),
          decode: decodeShifts,
        }),
      openingHours: (signal?: AbortSignal) => read("/opening-hours", decodeOpeningHours, signal),
      saveOpeningHours: async (hours: OpeningHours[]) =>
        session.request({
          method: "PUT",
          path: `${OPS}/opening-hours`,
          body: checked(openingHoursSchema, hours),
          decode: decodeOpeningHours,
        }),
      closures: (signal?: AbortSignal) => read("/closures", decodeClosures, signal),
      addClosure: async (data: Omit<Closure, "id">) =>
        session.request({
          method: "POST",
          path: `${OPS}/closures`,
          body: checked(closureSchema, data),
          decode: decodeClosure,
        }),
      removeClosure: async (id: number) =>
        session.request({
          method: "DELETE",
          path: `${OPS}/closures/${validId(id)}`,
          decode: decodeVoid,
        }),
    },
    staff: {
      /** What I can do at my store. */
      access: async (signal?: AbortSignal): Promise<StoreAccess> => read("/access", decodeStoreAccess, signal),
      list: (signal?: AbortSignal) => read("/staff", decodeStaff, signal),
      add: async (data: NewStaff) =>
        session.request({
          method: "POST",
          path: `${OPS}/staff`,
          body: checked(newStaffSchema, data),
          decode: decodeStaffMember,
        }),
      change: async (id: number, change: StaffChange) =>
        session.request({
          method: "PUT",
          path: `${OPS}/staff/${validId(id)}`,
          body: checked(staffChangeSchema, change),
          decode: decodeStaffMember,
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
      /** Pushes for the store go to this phone as well. */
      registerDevice: (token: string) =>
        session.request({
          method: "PUT",
          path: "/api/v1/notifications/devices",
          body: { app: "restaurant", platform: "android", token },
          decode: decodeVoid,
        }),
      markAllRead: () =>
        session.request({
          method: "PUT",
          path: "/api/v1/notifications/read-all",
          decode: decodeVoid,
        }),
    },
    /** To open a store. */
    application: {
      /** The store of who is signed in, or `null` as long as they have none. */
      mine: (signal?: AbortSignal) =>
        session.request({
          method: "GET",
          path: "/api/v1/restaurants/my-restaurant",
          signal,
          decode: (value) => (value === undefined || value === null ? null : decodeRestaurant(value)),
        }),
      send: async (application: StoreApplication) =>
        session.request({
          method: "POST",
          path: "/api/v1/restaurants",
          body: applicationToWire(application),
          decode: () => undefined,
        }),
      /** After it was refused: it is looked at again. */
      sendAgain: async (application: StoreApplication) =>
        session.request({
          method: "PUT",
          path: "/api/v1/restaurants/my-restaurant",
          body: applicationToWire(application),
          decode: () => undefined,
        }),
      /** The kinds of food a store can have. */
      types: (signal?: AbortSignal) =>
        session.request({
          method: "GET",
          path: "/api/v1/restaurant-types",
          query: { page: 0, size: 100 },
          signal,
          decode: decodeStoreTypes,
        }),
    },
    restaurant: {
      status: (signal?: AbortSignal) =>
        session.request({
          method: "GET",
          path: "/api/v1/restaurants/my-restaurant/status",
          signal,
          decode: (value) => {
            if (
              !value ||
              typeof value !== "object" ||
              !("status" in value) ||
              typeof value.status !== "string"
            )
              invalidResponse();
            return { status: value.status };
          },
        }),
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
          // The server says nothing but yes
          decode: (value) =>
            value === undefined ? undefined : decodeRestaurantMutation(value),
        }),
    },
    orders: {
      list: (params: PageParams = {}, signal?: AbortSignal) =>
        session.request({
          method: "GET",
          path: "/api/v1/orders/my-restaurant",
          query: {
            page: params.page,
            size: params.size,
            sort: params.sort,
            filter: params.filter,
          },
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
          body: { cancellationReason: reason },
          decode: decodeOrder,
        }),
    },
  };
}
