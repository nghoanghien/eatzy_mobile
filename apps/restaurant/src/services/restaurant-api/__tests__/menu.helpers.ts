import { RestaurantMockServer } from "../../../mocks/server";
import { createMockTransport } from "../../../mocks/transport";
import { RestaurantSession } from "../session";
import { createRestaurantApi } from "../api";
import { RestaurantApiError } from "../errors";
export const status = (code: number) => (error: unknown) =>
  error instanceof RestaurantApiError && error.status === code;
export async function setupMenu() {
  const server = new RestaurantMockServer();
  const session = new RestaurantSession(createMockTransport(server));
  await session.login({
    username: "restaurant.a@example.test",
    password: "eatzy123",
  });
  return { server, session, api: createRestaurantApi(session) };
}
