import type { InboxPage } from "@repo/types/restaurant-contract/notifications";
import type { IBackendRes } from "../../types/src";
import { http } from "./http";

/** What Eatzy tells the person who is signed in, newest first. */
export const notificationApi = {
  list: (beforeId?: number, size = 50) =>
    http.get<IBackendRes<InboxPage>>("/api/v1/notifications", { params: { beforeId, size } }) as unknown as Promise<
      IBackendRes<InboxPage>
    >,
  // These answer without a body
  markRead: (id: number) => http.put(`/api/v1/notifications/${id}/read`).then(() => undefined),
  markAllRead: () => http.put("/api/v1/notifications/read-all").then(() => undefined),
  /** PUT /api/v1/notifications/devices: pushes for the person who is signed in go to this phone as well */
  registerDevice: (app: "customer" | "driver", token: string) =>
    http.put("/api/v1/notifications/devices", { app, platform: "android", token }).then(() => undefined),
};
