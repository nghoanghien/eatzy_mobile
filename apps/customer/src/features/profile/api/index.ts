import { customerApi, addressApi } from "@repo/api";

export const getMyCustomerProfile = customerApi.getMyProfile;
export const createCustomerProfile = customerApi.createMyProfile;
export const updateCustomerProfile = customerApi.updateMyProfile;
export { addressApi };
