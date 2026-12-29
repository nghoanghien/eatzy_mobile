import { http } from "./http";
import { IBackendRes, ResultPaginationDTO, ResCustomerProfileDTO } from "../../types/src";

export type CustomerProfileInput = Partial<Omit<ResCustomerProfileDTO, "user">> & {
  user?: Partial<ResCustomerProfileDTO["user"]>;
};

/** What the server takes of a profile, under its own names. */
function customerProfileWrite({ date_of_birth, hometown, user }: CustomerProfileInput) {
  return {
    dateOfBirth: date_of_birth || undefined,
    hometown,
    user: user && {
      name: user.name || undefined,
      phoneNumber: user.phoneNumber && user.phoneNumber !== "No data" ? user.phoneNumber : undefined,
      gender: user.gender || undefined,
      address: user.address,
      avatar: user.avatar,
    },
  };
}

export const customerApi = {
  getAllCustomers: (params: any) => {
    return http.get<IBackendRes<ResultPaginationDTO<ResCustomerProfileDTO[]>>>("/api/v1/customer-profiles", { params }) as unknown as Promise<IBackendRes<ResultPaginationDTO<ResCustomerProfileDTO[]>>>;
  },
  getCustomerById: (id: number) => {
    return http.get<IBackendRes<ResCustomerProfileDTO>>(`/api/v1/customer-profiles/${id}`) as unknown as Promise<IBackendRes<ResCustomerProfileDTO>>;
  },
  getCustomerByUserId: (userId: number) => {
    return http.get<IBackendRes<ResCustomerProfileDTO>>(`/api/v1/customer-profiles/user/${userId}`) as unknown as Promise<IBackendRes<ResCustomerProfileDTO>>;
  },
  createCustomer: (data: any) => {
    return http.post<IBackendRes<ResCustomerProfileDTO>>("/api/v1/customer-profiles", data) as unknown as Promise<IBackendRes<ResCustomerProfileDTO>>;
  },
  updateCustomer: (data: any) => {
    return http.put<IBackendRes<ResCustomerProfileDTO>>("/api/v1/customer-profiles", data) as unknown as Promise<IBackendRes<ResCustomerProfileDTO>>;
  },
  deleteCustomer: (id: number) => {
    return http.delete<IBackendRes<void>>(`/api/v1/customer-profiles/${id}`) as unknown as Promise<IBackendRes<void>>;
  },
  getMyProfile: () => {
    return http.get<IBackendRes<ResCustomerProfileDTO>>("/api/v1/customer-profile/me") as unknown as Promise<IBackendRes<ResCustomerProfileDTO>>;
  },
  /** For a customer who has just registered: there is an account by then, and no profile yet. */
  createMyProfile: (data: CustomerProfileInput) => {
    return http.post<IBackendRes<ResCustomerProfileDTO>>("/api/v1/customer-profile/me", customerProfileWrite(data)) as unknown as Promise<IBackendRes<ResCustomerProfileDTO>>;
  },
  updateMyProfile: (data: CustomerProfileInput) => {
    return http.put<IBackendRes<ResCustomerProfileDTO>>("/api/v1/customer-profile/me", customerProfileWrite(data)) as unknown as Promise<IBackendRes<ResCustomerProfileDTO>>;
  }
};
