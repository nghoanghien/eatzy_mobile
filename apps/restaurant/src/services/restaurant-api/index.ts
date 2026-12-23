import { createMockTransport } from "../../mocks/transport";
import { RestaurantMockServer } from "../../mocks/server";
import { createRestaurantApi } from "./api";
import { readRestaurantConfig } from "./config";
import { RestaurantSession } from "./session";
import { createFetchTransport } from "./transport";

// Expo replaces direct EXPO_PUBLIC_* reads in the app bundle. Do not switch a
// shared singleton or infer mock mode from a failed network request.
export const restaurantConfig = readRestaurantConfig(
  process.env.EXPO_PUBLIC_ENABLE_MOCK,
  process.env.EXPO_PUBLIC_API_URL,
  typeof __DEV__ !== "undefined" && __DEV__,
);
const transport = restaurantConfig.isMock
  ? createMockTransport(new RestaurantMockServer(), 150)
  : createFetchTransport(restaurantConfig.apiUrl ?? "");
export const restaurantSession = new RestaurantSession(transport);
export const restaurantApi = createRestaurantApi(restaurantSession);

export { RestaurantApiError } from "./errors";
export type {
  RestaurantOrderDto,
  RestaurantDto,
  PageParams,
} from "./contracts";
