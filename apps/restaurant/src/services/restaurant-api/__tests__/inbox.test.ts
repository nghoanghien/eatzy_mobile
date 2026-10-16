import assert from "node:assert/strict";
import test from "node:test";
import { RestaurantMockServer } from "../../../mocks/server";
import { MockInbox } from "../../../mocks/inbox";
import { createMockTransport } from "../../../mocks/transport";
import { RestaurantSession } from "../session";
import { createRestaurantApi } from "../api";
import { decodeInboxPage, flattenInbox } from "../notifications";
import { RestaurantApiError } from "../errors";
import type { HttpRequest } from "../contracts";

const A = { username: "restaurant.a@example.test", password: "eatzy123" };
const B = { ...A, username: "restaurant.b@example.test" };
const status = (value: number) => (error: unknown) =>
  error instanceof RestaurantApiError && error.status === value;
async function setup() {
  const server = new RestaurantMockServer();
  const session = new RestaurantSession(createMockTransport(server));
  await session.login(A);
  return { server, session, api: createRestaurantApi(session) };
}

test("inbox cursor is descending, bounded and owner scoped; DTO has no fabricated order ID", async () => {
  const { session, api } = await setup();
  const first = await api.notifications.list();
  assert.equal(first.items.length, 50);
  assert.equal(first.hasMore, true);
  assert.equal(first.nextBeforeId, first.items[49]!.id);
  assert.ok(
    first.items.every(
      (item) => item.readAt === null && item.notification.orderId === undefined,
    ),
  );
  const second = await api.notifications.list(first.nextBeforeId!);
  assert.equal(second.items.length, 5);
  assert.equal(second.hasMore, false);
  assert.equal(second.nextBeforeId, null);
  assert.equal(
    new Set([...first.items, ...second.items].map((item) => item.id)).size,
    55,
  );
  await session.login(B);
  const other = await api.notifications.list();
  assert.equal(other.items.length, 3);
  assert.ok(
    other.items.every((item) => !first.items.some((old) => old.id === item.id)),
  );
  for (const size of [0, 101, 1.5])
    await assert.rejects(api.notifications.list(undefined, size), status(400));
  await assert.rejects(api.notifications.list(-1), status(400));
});

test("read-all covers unloaded pages, preserves first readAt and leaves later arrivals unread", async () => {
  const { server, api } = await setup();
  const first = await api.notifications.list();
  await api.notifications.markRead(first.items[0]!.id);
  const at = (await api.notifications.list()).items[0]!.readAt;
  assert.ok(at);
  assert.equal(await api.notifications.markAllRead(), undefined);
  assert.equal((await api.notifications.list()).items[0]!.readAt, at);
  const tail = await api.notifications.list(first.nextBeforeId!);
  assert.equal(tail.items.length, 5);
  assert.ok(tail.items.every((item) => item.readAt !== null));
  const arrived = server.notify(101, {
    type: "SYSTEM",
    destination: "/user/queue/system",
    message: "Sau read-all",
  });
  const latest = await api.notifications.list();
  assert.equal(latest.items[0]!.id, arrived.id);
  assert.equal(latest.items[0]!.readAt, null);
  assert.ok(latest.items.slice(1).every((item) => item.readAt !== null));
});

test("read-one foreign/missing IDs also return 204 without changing another owner's inbox", async () => {
  const { session, api } = await setup();
  const foreign = (await api.notifications.list()).items[0]!.id;
  await session.login(B);
  assert.equal(await api.notifications.markRead(foreign), undefined);
  assert.equal(await api.notifications.markRead(999999), undefined);
  await session.login(A);
  assert.equal((await api.notifications.list()).items[0]!.readAt, null);
});

test("notification read requests have no body and 204 truly has no envelope", async () => {
  const server = new RestaurantMockServer();
  const base = createMockTransport(server);
  const writes: HttpRequest[] = [];
  const session = new RestaurantSession({
    ...base,
    async send(request) {
      const response = await base.send(request);
      if (
        request.path.startsWith("/api/v1/notifications") &&
        request.method === "PUT"
      ) {
        writes.push(request);
        assert.equal(response.status, 204);
        assert.equal(response.body, undefined);
      }
      return response;
    },
  });
  const api = createRestaurantApi(session);
  await session.login(A);
  await api.notifications.markAllRead();
  await api.notifications.markRead(1);
  assert.deepEqual(
    writes.map((write) => [write.method, write.path, write.body]),
    [
      ["PUT", "/api/v1/notifications/read-all", undefined],
      ["PUT", "/api/v1/notifications/1/read", undefined],
    ],
  );
  await assert.rejects(
    session.request({
      method: "GET",
      path: "/api/v1/notifications",
      query: { userId: 102 },
      decode: decodeInboxPage,
    }),
    status(400),
  );
});

test("read-all cannot cross from an aborted A session into B", async () => {
  const { server, session, api } = await setup();
  server.enqueueFault({
    method: "PUT",
    path: "/api/v1/notifications/read-all",
    latencyMs: 30,
  });
  const canceled = assert.rejects(
    api.notifications.markAllRead(),
    (error) => error instanceof Error && error.name === "CanceledError",
  );
  await session.login(B);
  await canceled;
  assert.ok(
    (await api.notifications.list()).items.every(
      (item) => item.readAt === null,
    ),
  );
  await session.login(A);
  assert.ok(
    (await api.notifications.list()).items.every(
      (item) => item.readAt === null,
    ),
  );
});

test("retention excludes old rows and dedup keeps freshest page read state", () => {
  const now = Date.parse("2026-12-23T00:00:00Z");
  const store = new MockInbox(() => now);
  store.add(
    101,
    { type: "SYSTEM", destination: "/user/queue/system", message: "Expired" },
    now - 31 * 86400000,
  );
  const page = store.list(101, { size: "100" });
  assert.equal(page.items.length, 55);
  const item = page.items[0]!;
  const read = { ...item, readAt: new Date(now).toISOString() };
  const result = flattenInbox([
    { items: [read], hasMore: false, nextBeforeId: null },
    { items: [item], hasMore: false, nextBeforeId: null },
  ]);
  assert.equal(result.length, 1);
  assert.equal(result[0]!.readAt, read.readAt);
  assert.throws(() =>
    decodeInboxPage({
      items: [item, item],
      hasMore: false,
      nextBeforeId: null,
    }),
  );
  assert.throws(() =>
    decodeInboxPage({
      items: [
        { ...item, notification: { ...item.notification, orderId: "1" } },
      ],
      hasMore: false,
      nextBeforeId: null,
    }),
  );
  assert.throws(() =>
    decodeInboxPage({ items: [item], hasMore: true, nextBeforeId: null }),
  );
  assert.throws(() =>
    decodeInboxPage({ items: [], hasMore: true, nextBeforeId: 1 }),
  );
});
