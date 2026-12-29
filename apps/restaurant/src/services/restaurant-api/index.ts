import {
  createMockTransport,
  RestaurantMockServer,
} from "@repo/mock/restaurant";
import type { MockFault } from "@repo/mock/restaurant/server";
import {
  createRestaurantApi,
  readRestaurantConfig,
  RestaurantSession,
  createFetchTransport,
  forServer,
} from "@repo/api/restaurant";
import { connectLive } from "@repo/app-ui/live";
import { DESTINATIONS, RestaurantEvents } from "../restaurant-sync/events";

// Expo replaces direct EXPO_PUBLIC_* reads in the app bundle. Do not switch a
// shared singleton or infer mock mode from a failed network request.
export const restaurantConfig = readRestaurantConfig(
  process.env.EXPO_PUBLIC_ENABLE_MOCK,
  process.env.EXPO_PUBLIC_API_URL,
  typeof __DEV__ !== "undefined" && __DEV__,
);
const mockServer = restaurantConfig.isMock
  ? new RestaurantMockServer()
  : undefined;
mockServer?.reset({ orderCountPerRestaurant: 125, hasFullMenu: true });
mockServer?.startTraffic();
const transport = mockServer
  ? createMockTransport(mockServer, 150)
  : forServer(createFetchTransport(restaurantConfig.apiUrl ?? ""));
export const restaurantSession = new RestaurantSession(transport);
export const restaurantApi = createRestaurantApi(restaurantSession);
export const restaurantEvents = new RestaurantEvents(
  mockServer?.connectEvents ??
    ((token, onNews, onState) =>
      connectLive(token, DESTINATIONS, onNews, onState)),
);
restaurantSession.observeCredentials(restaurantEvents.setCredentials);

// Development console only, never rendered in product flows. No credential getters.
if (typeof __DEV__ !== "undefined" && __DEV__ && mockServer) {
  const dev = {
    traffic: () =>
      mockServer.calls.map(({ method, path }) => ({ method, path })),
    clearTrace: () => {
      mockServer.calls.length = 0;
    },
    // Explicit test faults only. Never expose response bodies or session tokens.
    fault: ({
      method,
      path,
      status,
      latencyMs,
      timeoutAfterCommit,
    }: Pick<
      MockFault,
      "method" | "path" | "status" | "latencyMs" | "timeoutAfterCommit"
    >) =>
      mockServer.enqueueFault({
        method,
        path,
        status,
        latencyMs,
        timeoutAfterCommit,
      }),
    expireAccess: (userId = 101) => mockServer.expireAccess(userId),
    revoke: (userId = 101) => mockServer.revoke(userId),
    newReview: (restaurantId = 1, rating = 5) =>
      mockServer.newReview(restaurantId, rating),
    settleOrder: (id: number, net: number | null, commission: number | null) =>
      mockServer.settleOrder(id, net, commission),
    newOrder: (restaurantId = 1) => mockServer.newOrder(restaurantId),
    system: (userId = 101) =>
      mockServer.notify(userId, {
        type: "SYSTEM",
        message: "A new sample notification",
        destination: "/user/queue/system",
      }).id,
    repeat: (userId = 101) => mockServer.repeatLastEvent(userId),
    connection: (online: boolean) => mockServer.setEventOnline(online),
    driver: (
      id: number,
      action: Parameters<RestaurantMockServer["driverScenario"]>[1],
      driverId?: number,
    ) => mockServer.driverScenario(id, action, driverId),
  };
  Object.assign(globalThis, { __EATZY_RESTAURANT_DEV__: dev });
}

export { RestaurantApiError } from "./errors";
export type {
  RestaurantOrderDto,
  RestaurantDto,
  PageParams,
} from "./contracts";
