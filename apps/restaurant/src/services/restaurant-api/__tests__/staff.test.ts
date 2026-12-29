import assert from "node:assert/strict";
import test from "node:test";
import { createRestaurantApi, RestaurantSession } from "@repo/api/restaurant";
import type { RestaurantOrderDto } from "@repo/types/restaurant-contract/contracts";
import { createMockTransport, RestaurantMockServer } from "@repo/mock/restaurant";

import { cookingArrivals, cookingBaseline } from "../../restaurant-sync/arrivals";

const refused = (error: unknown) => (error as { status?: number }).status === 403;

async function signIn(server: RestaurantMockServer, who: string, password = "eatzy123") {
  const api = createRestaurantApi(new RestaurantSession(createMockTransport(server, 0)));
  await api.auth.login({ username: `${who}@example.test`, password });
  return api;
}

test("each role gets its own rights, and the server refuses the rest", async () => {
  const server = new RestaurantMockServer();
  const kitchen = await signIn(server, "kitchen.a");
  assert.equal((await kitchen.staff.access()).role, "KITCHEN");
  await assert.rejects(kitchen.orders.accept(1001), refused);
  await assert.rejects(kitchen.wallet.mine(), refused);
  await assert.rejects(kitchen.ops.shifts(), refused);
  await kitchen.ops.stock();
  const dish = (await kitchen.menu.mine()).dishes.flatMap((part) => part.dishes)[0]!;
  assert.equal((await kitchen.menu.setAvailability(dish.id, 0)).availabilityQuantity, 0);
  await assert.rejects(kitchen.menu.deleteDish(dish.id), refused);

  const cashier = await signIn(server, "cashier.a");
  assert.equal((await cashier.orders.accept(1001)).orderStatus, "PREPARING");
  await assert.rejects(cashier.reviews.mine(), refused);
  const manager = await signIn(server, "manager.a");
  await manager.reviews.mine();
  await assert.rejects(manager.wallet.mine(), refused);
  await assert.rejects(manager.staff.list(), refused);
});

test("the owner adds somebody, changes the role and locks the account", async () => {
  const server = new RestaurantMockServer();
  const owner = await signIn(server, "restaurant.a");
  const added = await owner.staff.add({
    name: "An",
    email: "an@example.test",
    password: "secret-word",
    role: "CASHIER",
  });
  const an = await signIn(server, "an", "secret-word");
  assert.equal((await an.staff.access()).role, "CASHIER");
  await owner.staff.change(added.id, { role: "KITCHEN" });
  assert.equal((await an.staff.access()).role, "KITCHEN");
  assert.equal((await owner.staff.change(added.id, { isActive: false })).isActive, false);
  await assert.rejects(an.staff.access());
  await assert.rejects(signIn(server, "an", "secret-word"));
});

test("the kitchen is called for orders that others confirmed since it looked", () => {
  const orders = (...statuses: string[]) =>
    statuses.map((orderStatus, i) => ({ id: i + 1, orderStatus }) as never as RestaurantOrderDto);
  const seen = cookingBaseline(orders("PENDING", "PREPARING", "READY"));
  assert.deepEqual(cookingArrivals(orders("PREPARING", "PREPARING", "READY", "PENDING"), seen), [1]);
});
