// Export all data
export * from "./data/auth.mock";
export * from "./data/categories.mock";
export * from "./data/restaurants.mock";
export * from "./data/dishes.mock";
export * from "./data/orders.mock";
export * from "./data/drivers.mock";
export * from "./data/customers.mock";
export * from "./data/wallets.mock";
export * from "./data/reviews.mock";
export * from "./data/vouchers.mock";
export * from "./data/reports.mock";
export * from "./data/systemConfig.mock";
export * from "./data/chats.mock";

// Export Mock Database
export { mockDb } from "./services/mockDb";
export { RestaurantMockServer, createMockTransport } from "./restaurant";

// Super admin: made up data and the backend's filter language
export { createAdminSeed, type AdminSeed, type AdminUser } from "./data/adminSeed";
export { compileFilter, compareBy, plain } from "./services/filter";
