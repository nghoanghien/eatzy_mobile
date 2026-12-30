// Main API exports
export {
  http,
  getAccessToken,
  onAccessToken,
  onSessionEnd,
  setAccessToken,
  refreshAuthSession,
  ensureValidToken,
  isAccessTokenStale,
  isMockModeEnabled,
  setMockMode,
} from "./http";
export { SAMPLE_DRIVER_PLACE } from "./driverMock";
export { getCurrentAppRole, setAppRole, setSampleUser, handleMockRequest } from "./mockAdapter";
export { authApi } from "./auth";
export { newPasswordIssues, passwordMessage, type PasswordResetApi } from "./password";
export { SAMPLE_OTP, sampleSocket } from "./mockAdapter";
export { cartApi } from "./cart";
export { bankTransferApi } from "./bank-transfer";
export { paymentApi } from "./payment";
export { voucherApi } from "./voucher";
export { toVoucherWriteRequest, type VoucherFormInput } from "./voucher-write";
export { driverKycFields, makeDriverKycSubmission, isConflict, makeDriverProfilePatch } from "./driver-kyc";
export { favoriteApi } from "./favorite";
export { driverApi, type DriverApplication } from "./driver";
export { notificationApi } from "./notification";
export { reportApi } from "./report";
export { systemConfigApi } from "./system-config";
export { fileApi, type UploadableFile } from "./file";
export { userApi } from "./user";
export { adminApi } from "./admin";
export { customerApi, type CustomerProfileInput } from "./customer";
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
export { deliveredBetween, type LoadOrders } from "./order/delivered";
export * from "./order/mappers/order.mapper";

// Wallet module exports
export { walletApi } from "./wallet";
export * from "./wallet/mappers/wallet.mapper";

export { chatApi } from "./chat";
export * from "./directions";
