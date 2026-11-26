import assert from "node:assert/strict";
import test from "node:test";
import { RestaurantMockServer } from "../../../mocks/server";
import { createMockTransport } from "../../../mocks/transport";
import { createFixtures } from "../../../mocks/fixtures";
import { applyKitchenAction } from "../../../mocks/kitchen";
import { RestaurantSession } from "../session";
import { createRestaurantApi } from "../api";
import { RestaurantApiError } from "../errors";
import {
  mapOrderResponseToRestaurantOrder as map,
  mapApiStatusToRestaurantTab as tab,
} from "../../../features/orders/utils/order.mappers";

const credentials = {
  username: "restaurant.a@example.test",
  password: "eatzy123",
};
const hasStatus = (status: number) => (error: unknown) =>
  error instanceof RestaurantApiError && error.status === status;
async function setup() {
  const server = new RestaurantMockServer();
  const transport = createMockTransport(server);
  const session = new RestaurantSession(transport);
  await session.login(credentials);
  return { server, transport, session, api: createRestaurantApi(session) };
}

test("kitchen enforces owner/state, reason, missing ID and exact numeric identity", async () => {
  const { api } = await setup();
  await assert.rejects(api.orders.accept(2001), hasStatus(403));
  await assert.rejects(api.orders.ready(9999), hasStatus(404));
  await assert.rejects(api.orders.accept(Number("ORD-1001")), hasStatus(400));
  await assert.rejects(api.orders.reject(1001, "  "), hasStatus(400));
  assert.equal((await api.orders.detail(1001)).orderStatus, "PENDING");
  await assert.rejects(api.orders.ready(1001), hasStatus(409));
  assert.equal((await api.orders.accept(1001)).orderStatus, "PREPARING");
  await assert.rejects(api.orders.reject(1001, "Hết món"), hasStatus(409));
  assert.equal((await api.orders.ready(1001)).orderStatus, "READY");
  await assert.rejects(api.orders.ready(1001), hasStatus(409));
});

test("duplicate concurrent writes commit once and reject second with 409", async () => {
  const { api } = await setup();
  const result = await Promise.allSettled([
    api.orders.accept(1001),
    api.orders.accept(1001),
  ]);
  assert.equal(result.filter((item) => item.status === "fulfilled").length, 1);
  const failure = result.find((item) => item.status === "rejected");
  assert.ok(failure?.status === "rejected" && hasStatus(409)(failure.reason));
  assert.equal((await api.orders.detail(1001)).orderStatus, "PREPARING");
});

test("reject reason round trips unicode/query chars and moves out of kitchen filter", async () => {
  const { api } = await setup();
  const reason = "Hết món & chờ? #1";
  const result = await api.orders.reject(1001, reason);
  assert.equal(result.cancellationReason, reason);
  assert.equal(result.orderStatus, "REJECTED");
  const kitchen = await api.orders.list({ filter: "orderStatus:'PENDING'" });
  assert.equal(kitchen.meta.total, 0);
  const history = await api.orders.list({
    filter: "orderStatus:'REJECTED'",
    size: 1,
  });
  assert.equal(history.meta.total, 2);
  assert.equal(
    (
      await api.orders.list({
        filter: "orderStatus:'REJECTED'",
        size: 1,
        page: 2,
      })
    ).result.length,
    1,
  );
});

test("timeout after committed write is reconciled by read without replay", async () => {
  const { server, api } = await setup();
  server.enqueueFault({
    method: "PATCH",
    path: "/api/v1/orders/1001/restaurant/accept",
    timeoutAfterCommit: true,
  });
  await assert.rejects(
    api.orders.accept(1001),
    (error) =>
      error instanceof RestaurantApiError && error.code === "ETIMEDOUT",
  );
  assert.equal((await api.orders.detail(1001)).orderStatus, "PREPARING");
  assert.equal(
    server.calls.filter((call) => call.method === "PATCH").length,
    1,
  );
});

test("close/open is owner-scoped and does not remove cooking orders; denied/timeout preserve truthful reads", async () => {
  const { api, session, server } = await setup();
  await api.orders.accept(1001);
  assert.equal((await api.restaurant.setOpen(false))?.status, "CLOSED");
  assert.equal((await api.orders.detail(1001)).orderStatus, "PREPARING");
  server.enqueueFault({
    method: "POST",
    path: "/api/v1/restaurants/open",
    status: 403,
  });
  await assert.rejects(api.restaurant.setOpen(true), hasStatus(403));
  assert.equal((await api.restaurant.getMine()).status, "CLOSED");
  server.enqueueFault({
    method: "POST",
    path: "/api/v1/restaurants/open",
    timeoutAfterCommit: true,
  });
  await assert.rejects(api.restaurant.setOpen(true));
  assert.equal((await api.restaurant.getMine()).status, "OPEN");
  await session.login({
    ...credentials,
    username: "restaurant.b@example.test",
  });
  assert.equal((await api.restaurant.getMine()).status, "CLOSED");
});

test("driver offer, acceptance, expiry, reassignment and delivery stay observable even under READY", async () => {
  const { api, server } = await setup();
  let order = await api.orders.detail(1003);
  assert.equal(map(order).driverAcceptance, "finding");
  server.driverScenario(1003, "offer", 301);
  order = await api.orders.detail(1003);
  assert.equal(order.orderStatus, "READY");
  assert.equal(map(order).driverAcceptance, "pending");
  assert.ok(order.driverOfferExpiresAt);
  server.driverScenario(1003, "expire");
  assert.equal(map(await api.orders.detail(1003)).driver, undefined);
  server.driverScenario(1003, "offer", 302);
  assert.equal(map(await api.orders.detail(1003)).driver?.id, "302");
  server.driverScenario(1003, "accept");
  order = await api.orders.detail(1003);
  assert.equal(order.orderStatus, "READY");
  assert.equal(map(order).driverAcceptance, "accepted");
  assert.equal(order.assignedAt, undefined);
  assert.equal(order.driverOfferExpiresAt, null);
  server.driverScenario(1003, "pickup");
  server.driverScenario(1003, "arrive");
  assert.equal(tab((await api.orders.detail(1003)).orderStatus), "picked");
  server.driverScenario(1003, "deliver");
  const history = await api.orders.list({ filter: "orderStatus:'DELIVERED'" });
  assert.ok(history.result.some((item) => item.id === 1003));
});

test("mapper keeps unknown states nonactionable, full IDs, zero, omitted identity and snapshot null", () => {
  const raw = createFixtures().orders[3]!;
  const order = map({
    ...raw,
    id: 987654321,
    orderStatus: "FUTURE_STATE",
    subtotal: 100,
    restaurantCommissionAmount: 0,
    restaurantNetEarning: undefined,
  });
  assert.equal(order.code, "987654321");
  assert.equal(order.rawOrderStatus, "FUTURE_STATE");
  assert.equal(order.status, "unsupported");
  assert.equal(order.restaurantCommissionAmount, 0);
  assert.equal(order.restaurantNetEarning, null);
  assert.equal(order.deliveryLocation.distance, "0 km");
  assert.equal(order.driver, undefined);
  assert.equal(order.customer.phoneNumber, undefined);
  assert.equal(order.items[0]!.options?.addons?.[0]?.price, 0);
  for (const alias of ["PLACED", "PREPARED", "PICKED"])
    assert.equal(tab(alias), "unsupported");
});

test("workflow requiring review or still pending cannot be advanced by kitchen", () => {
  for (const workflowStatus of [
    "REQUIRES_REVIEW",
    "CANCEL_PENDING",
    "FUTURE_WORKFLOW",
  ]) {
    const order = { ...createFixtures().orders[0]!, workflowStatus };
    assert.throws(() => applyKitchenAction(order, "accept"), hasStatus(409));
    assert.equal(order.orderStatus, "PENDING");
  }
});

test("paging covers more than 100 owner orders and filtering reflects mutations across pages", async () => {
  const { server, session, api } = await setup();
  server.reset({ orderCountPerRestaurant: 125 });
  await session.login(credentials);
  const ids = new Set<number>();
  for (let page = 1; page <= 7; page++) {
    const result = await api.orders.list({ page, size: 20, sort: "id,asc" });
    assert.equal(result.meta.total, 125);
    assert.equal(result.meta.pages, 7);
    for (const order of result.result) {
      assert.equal(order.restaurant.id, 1);
      assert.ok(!ids.has(order.id));
      ids.add(order.id);
    }
  }
  assert.equal(ids.size, 125);
  const before = await api.orders.list({
    filter: "orderStatus:'PENDING'",
    size: 20,
  });
  assert.equal(before.meta.total, 25);
  await api.orders.accept(1001);
  assert.equal(
    (await api.orders.list({ filter: "orderStatus:'PENDING'" })).meta.total,
    24,
  );
  assert.equal(
    (await api.orders.list({ filter: "orderStatus:'PREPARING'" })).meta.total,
    26,
  );
});

test("expired driver offer cannot be accepted, and accepted driver is not inferred from PREPARING", async () => {
  let now = Date.parse("2026-12-23T00:00:00Z");
  const server = new RestaurantMockServer(() => now);
  const session = new RestaurantSession(createMockTransport(server));
  const api = createRestaurantApi(session);
  await session.login(credentials);
  server.driverScenario(1002, "offer");
  now += 30001;
  assert.throws(() => server.driverScenario(1002, "accept"), hasStatus(409));
  server.driverScenario(1002, "expire");
  server.driverScenario(1002, "offer");
  server.driverScenario(1002, "accept");
  assert.equal(map(await api.orders.detail(1002)).driverAcceptance, "accepted");
});
