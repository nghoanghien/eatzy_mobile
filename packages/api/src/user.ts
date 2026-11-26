import { http } from "./http";
import { IBackendRes, ResultPaginationDTO } from "../../types/src";

export const userApi = {
  getAllUsers: (params: any) => {
    return http.get<IBackendRes<ResultPaginationDTO<any[]>>>("/api/v1/users", { params }) as unknown as Promise<IBackendRes<ResultPaginationDTO<any[]>>>;
  },
  getUserById: (id: number) => {
    return http.get<IBackendRes<any>>(`/api/v1/users/${id}`) as unknown as Promise<IBackendRes<any>>;
  },
  createUser: (data: any) => {
    return http.post<IBackendRes<any>>("/api/v1/users", data) as unknown as Promise<IBackendRes<any>>;
  },
  /** Takes the whole account: a field that is left out is emptied. */
  updateUser: (data: any) => {
    return http.put<IBackendRes<any>>("/api/v1/users", data) as unknown as Promise<IBackendRes<any>>;
  },
  renameUser: async (id: number, name: string) => {
    const { data } = await userApi.getUserById(id);
    if (!data) throw new Error("Account not found");
    const { address, age, gender, phoneNumber } = data;
    return userApi.updateUser({ id, name, address, age, gender, phoneNumber });
  },
  deleteUser: (id: number) => {
    return http.delete<IBackendRes<void>>(`/api/v1/users/${id}`) as unknown as Promise<IBackendRes<void>>;
  },
  updateUserStatus: (id: number, isActive: boolean) => {
    return http.put<IBackendRes<any>>(`/api/v1/users/${id}/active`, null, { params: { isActive } }) as unknown as Promise<IBackendRes<any>>;
  }
};
