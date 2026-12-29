import type { Admin, AdminChange, IBackendRes, NewAdmin } from "@repo/types";
import { http } from "./http";

const PATH = "/api/v1/users/admins";

/** The admins themselves. Only a main one is let in, and nobody changes their own access. */
export const adminApi = {
  list: () => http.get(PATH) as unknown as Promise<IBackendRes<Admin[]>>,
  add: (admin: NewAdmin) => http.post(PATH, admin) as unknown as Promise<IBackendRes<Admin>>,
  change: (id: number, change: AdminChange) =>
    http.put(`${PATH}/${id}`, change) as unknown as Promise<IBackendRes<Admin>>,
};
