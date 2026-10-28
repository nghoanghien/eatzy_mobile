import assert from "node:assert/strict";
import test from "node:test";
import { setupMenu, status } from "./menu.helpers";
import { RestaurantMockServer } from "../../../mocks/server";
import { createMockTransport } from "../../../mocks/transport";
import { RestaurantSession } from "../session";
import { createRestaurantApi } from "../api";
async function setup() {
  const result = await setupMenu();
  result.server.reset({ orderCountPerRestaurant: 125 });
  await result.session.login({
    username: "restaurant.a@example.test",
    password: "eatzy123",
  });
  return result;
}
test("review pages use stable owner ID and summary spans unloaded pages with independent null metrics", async () => {
  const { api } = await setup();
  const first = await api.reviews.byRestaurant(1);
  assert.equal(first.meta.total, 25);
  assert.equal(first.result.length, 20);
  const last = await api.reviews.byRestaurant(1, 2);
  assert.equal(last.result.length, 5);
  assert.equal(
    new Set([...first.result, ...last.result].map((row) => row.id)).size,
    25,
  );
  assert.equal((await api.reviews.byRestaurant(1, 3)).result.length, 0);
  const summary = await api.reviews.summary();
  assert.equal(summary.totalReviews, 25);
  assert.equal(summary.averageResponseTime, null);
  assert.notEqual(
    summary.averageRating,
    first.result.reduce((sum, row) => sum + row.rating, 0) /
      first.result.length,
  );
  assert.equal((await api.reviews.mine()).meta.pageSize, undefined);
  await assert.rejects(api.reviews.byRestaurant(2), status(403));
  await assert.rejects(api.reviews.detail(20001), status(403));
  await assert.rejects(api.reviews.detail(99999), status(404));
});
test("review reply checks ownership/body, changes GET and response rate while keeping rating buckets", async () => {
  const { api, server, session } = await setup();
  const before = await api.reviews.summary();
  const review = (await api.reviews.byRestaurant(1)).result.find(
    (row) => row.reply === null,
  )!;
  await api.reviews.reply(review.id, " Cảm ơn & hẹn gặp lại! ");
  assert.deepEqual(server.calls.at(-1)?.bodyKeys.sort(), ["id", "reply"]);
  assert.equal(
    (await api.reviews.detail(review.id)).reply,
    "Cảm ơn & hẹn gặp lại!",
  );
  const after = await api.reviews.summary();
  assert.deepEqual(after.ratingDistribution, before.ratingDistribution);
  assert.ok(after.responseRate > before.responseRate);
  await assert.rejects(api.reviews.reply(20001, "Sai chủ"), status(403));
  await assert.rejects(api.reviews.reply(review.id, "  "), status(400));
  await assert.rejects(
    session.request({
      method: "PUT",
      path: "/api/v1/reviews",
      body: { id: review.id, reply: "Sai", rating: 5 },
      decode: (value) => value,
    }),
    status(400),
  );
  await assert.rejects(
    session.request({
      method: "GET",
      path: "/api/v1/restaurants/reports/reviews",
      query: { startDate: "2026-01-01" },
      decode: (value) => value,
    }),
    status(400),
  );
  await assert.rejects(
    session.request({
      method: "GET",
      path: "/api/v1/reviews/my-restaurant",
      query: { page: 2 },
      decode: (value) => value,
    }),
    status(400),
  );
});
test("new review scenario updates list/summary by ID even when names collide; timeout write is read back once", async () => {
  const { api, server, session } = await setup();
  const before = await api.reviews.summary();
  const id = server.newReview(1, 1);
  const page = await api.reviews.byRestaurant(1);
  assert.equal(page.result[0]?.id, id);
  assert.equal(page.meta.total, 26);
  assert.equal(
    (await api.reviews.summary()).totalReviews,
    before.totalReviews + 1,
  );
  server.enqueueFault({
    method: "PUT",
    path: "/api/v1/reviews",
    timeoutAfterCommit: true,
  });
  await assert.rejects(api.reviews.reply(id, "Phản hồi đã lưu"));
  assert.equal((await api.reviews.detail(id)).reply, "Phản hồi đã lưu");
  assert.equal(
    server.calls.filter(
      (call) => call.path === "/api/v1/reviews" && call.method === "PUT",
    ).length,
    1,
  );
  await session.login({
    username: "restaurant.b@example.test",
    password: "eatzy123",
  });
  const other = await api.reviews.byRestaurant(2);
  assert.equal(other.meta.total, 25);
  assert.equal((await api.reviews.summary()).totalReviews, 25);
  assert.ok(
    other.result.every((review) => review.id >= 20000 && review.id < 30000),
  );
  assert.equal(other.result[0]?.targetName, page.result[1]?.targetName);
});
test("review summary empty and failure remain distinguishable, and old account writes abort", async () => {
  const { api, server, session } = await setup();
  server.reset({ emptyOrders: true, orderCountPerRestaurant: 0 });
  await session.login({
    username: "restaurant.a@example.test",
    password: "eatzy123",
  });
  assert.equal((await api.reviews.summary()).totalReviews, 0);
  server.enqueueFault({
    method: "GET",
    path: "/api/v1/restaurants/reports/reviews",
    status: 503,
  });
  await assert.rejects(api.reviews.summary(), status(503));
  const id = server.newReview.bind(server);
  assert.throws(() => id(999));
  server.reset({ orderCountPerRestaurant: 125 });
  await session.login({
    username: "restaurant.a@example.test",
    password: "eatzy123",
  });
  server.enqueueFault({
    method: "PUT",
    path: "/api/v1/reviews",
    latencyMs: 100,
  });
  const rejected = assert.rejects(api.reviews.reply(10001, "Cũ"));
  await session.login({
    username: "restaurant.b@example.test",
    password: "eatzy123",
  });
  await rejected;
  assert.notEqual((await api.reviews.detail(20001)).reply, "Cũ");
});

test("reply response time uses minutes and empty-order reset cannot leave orphan review seeds", async () => {
  let now = Date.parse("2026-12-25T14:00:00Z");
  const server = new RestaurantMockServer(() => now);
  const session = new RestaurantSession(createMockTransport(server));
  const api = createRestaurantApi(session);
  const login = () =>
    session.login({
      username: "restaurant.a@example.test",
      password: "eatzy123",
    });
  await login();
  const id = server.newReview(1, 5);
  now += 30000;
  await api.reviews.reply(id, "Đã phản hồi");
  assert.equal((await api.reviews.summary()).averageResponseTime, 0.5);
  server.reset({ emptyOrders: true, orderCountPerRestaurant: 125 });
  await login();
  assert.equal((await api.reviews.summary()).totalReviews, 0);
  assert.equal((await api.reviews.byRestaurant(1)).result.length, 0);
});
