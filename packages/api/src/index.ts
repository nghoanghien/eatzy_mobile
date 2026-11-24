// Main API exports
export {
  http,
  getAccessToken,
  onAccessToken,
  setAccessToken,
  refreshAuthSession,
  ensureValidToken,
  getRefreshToken,
  setRefreshToken,
  clearRefreshToken,
  setRefreshTokenHandler,
  isMockModeEnabled,
  setMockMode,
} from "./http";
export { getCurrentAppRole, setAppRole, handleMockRequest } from "./mockAdapter";
export { authApi } from "./auth";
export { cartApi } from "./cart";
export { voucherApi } from "./voucher";
export { toVoucherWriteRequest, type VoucherFormInput } from "./voucher-write";
export { driverKycFields, makeDriverKycSubmission, driverProfileError, makeDriverProfilePatch } from "./driver-kyc";
export { favoriteApi } from "./favorite";
export {
  driverApi,
  type DriverLocationPoint,
  type DriverBatchLocationPayload,
  type DriverBatchLocationResponse,
} from "./driver";
export { reportApi } from "./report";
export { systemConfigApi } from "./system-config";
export { fileApi, type UploadableFile } from "./file";
export { userApi } from "./user";
export { customerApi } from "./customer";
export { addressApi } from "./address";
export { reviewApi, type ReviewDTO } from "./review";

// Restaurant module exports
export {
  restaurantApi,
  restaurantTypeApi,
  dishApi,
  menuCategoryApi,
  restaurantDetailApi,
  type ResRestaurantDTO,
  type BackendDishDTO,
  type MenuCategoryDTO,
  type PaginationParams,
  type RestaurantSearchParams,
  type BackendRestaurantDetailDTO,
  type BackendRestaurantMenuDTO,
} from "./restaurant";

export * from "./restaurant/mappers/dish.mapper";
export * from "./restaurant/mappers/menu-category.mapper";
export * from "./restaurant/mappers/restaurant.mapper";

// Order module exports
export { orderApi, type AdminDashboard, type AdminDashboardStats } from "./order";
export * from "./order/mappers/order.mapper";

// Wallet module exports
export { walletApi } from "./wallet";
export * from "./wallet/mappers/wallet.mapper";

export { chatApi } from "./chat";
export * from "./directions";
export {
  createRestaurantApi,
  RestaurantSession,
  createFetchTransport,
  readRestaurantConfig,
} from "./restaurant-client";
