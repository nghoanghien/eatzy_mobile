import assert from "node:assert/strict";
import test from "node:test";
import { RestaurantMockServer } from "../../../mocks/server";
import { createMockTransport } from "../../../mocks/transport";
import { RestaurantSession } from "../session";
import { createRestaurantApi } from "../api";
import { RestaurantApiError } from "../errors";
export const status = (code: number) => (error: unknown) => error instanceof RestaurantApiError && error.status === code;
export async function setupMenu() {
  const server = new RestaurantMockServer();
  const session = new RestaurantSession(createMockTransport(server));
  await session.login({ username: "restaurant.a@example.test", password: "eatzy123" });
  return { server, session, api: createRestaurantApi(session) };
}
test("menu reads arrays/tree and fetches full detail; enforces owner and missing IDs", async () => {
  const { api } = await setupMenu();
  const dishes = await api.menu.dishes(1);
  assert.equal(dishes.length, 2);
  assert.equal(dishes[0]?.menuOptionGroupCount, 1);
  assert.equal(dishes[0]?.menuOptionGroups, undefined);
  assert.equal((await api.menu.dish(101)).menuOptionGroups?.[0]?.menuOptions[1]?.available, false);
  assert.equal((await api.menu.tree(1)).dishes[0]?.dishes.length, 2);
  assert.equal((await api.menu.categories(1)).length, 2);
  await assert.rejects(api.menu.dishes(2), status(403));
  await assert.rejects(api.menu.dish(201), status(403));
  await assert.rejects(api.menu.dish(999), status(404));
  await assert.rejects(api.menu.dish(NaN), status(400));
});
