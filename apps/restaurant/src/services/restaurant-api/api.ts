import type { PageParams } from "./contracts";
import {
  decodeOrder,
  decodePage,
  decodeRestaurant,
  positiveId,
} from "./decoders";
import { RestaurantApiError } from "./errors";
import { RestaurantSession } from "./session";

export function createRestaurantApi(session: RestaurantSession) {
  const validId = (id: number) => {
    if (!positiveId(id)) throw new RestaurantApiError("ID không hợp lệ.", 400);
    return id;
  };
  return {
    auth: session,
    restaurant: {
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
      // Wire requests are defined here. Mock mutations intentionally remain
      // unsupported until the phase-2 state machine is verified against source.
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
