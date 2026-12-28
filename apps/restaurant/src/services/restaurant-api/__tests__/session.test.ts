import assert from "node:assert/strict";
import test from "node:test";
import { QueryClient } from "@tanstack/react-query";
import { bindSessionCache } from "../../../features/auth/utils/session-cache";
import { RestaurantMockServer } from "../../../mocks/server";
import { createMockTransport } from "../../../mocks/transport";
import type { HttpRequest, HttpResponse, Transport } from "../contracts";
import { createRestaurantApi } from "../api";
import { RestaurantSession } from "../session";
import { RestaurantApiError } from "../errors";
import { decodeLogin } from "../decoders";
import { unwrap } from "../transport";

const A = { username: "restaurant.a@example.test", password: "eatzy123" };
const B = { username: "restaurant.b@example.test", password: "eatzy123" };
const status = (value: number) => (error: unknown) =>
  error instanceof RestaurantApiError && error.status === value;
const canceled = (error: unknown) =>
  error instanceof Error && error.name === "CanceledError";
function deferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}
function setup(server = new RestaurantMockServer()) {
  const transport = createMockTransport(server);
  const session = new RestaurantSession(transport);
  return { server, transport, session, api: createRestaurantApi(session) };
}

test("login/account use fixture role and snapshots never expose credentials", async () => {
  const { session, api, server } = setup();
  assert.equal((await session.login(A)).id, 101);
  assert.equal((await session.account()).user.role.name, "RESTAURANT");
  assert.equal((await api.restaurant.getMine()).id, 1);
  assert.deepEqual(Object.keys(session.getSnapshot()).sort(), [
    "epoch",
    "status",
    "user",
  ]);
  assert.equal(server.calls[0]!.hasAuthorization, false);
  assert.deepEqual(server.calls[0]!.bodyKeys.sort(), ["password", "username"]);
  assert.equal(server.calls[0]!.namespace, undefined);
});

test("invalid password, wrong role and oversized UTF-8 login do not trigger refresh or fake success", async () => {
  const { session, server } = setup();
  await assert.rejects(session.login({ ...A, password: "wrong" }), status(401));
  assert.equal(session.getSnapshot().status, "anonymous");
  await assert.rejects(
    session.login({ username: "customer@example.test", password: A.password }),
    status(403),
  );
  assert.equal(session.getSnapshot().user, null);
  await assert.rejects(
    session.login({ username: "ệ".repeat(30000), password: A.password }),
    status(413),
  );
  assert.equal(
    server.calls.filter((call) => call.path.endsWith("/refresh")).length,
    0,
  );
});

test("client-supplied role/restaurant cannot grant permission", async () => {
  const { transport } = setup();
  const response = await transport.send({
    method: "POST",
    path: "/api/v1/auth/login",
    headers: { "X-Eatzy-App": "restaurant" },
    body: {
      username: "customer@example.test",
      password: A.password,
      role: "RESTAURANT",
      restaurantId: 1,
    },
  });
  const login = unwrap(response, decodeLogin);
  assert.equal(login.user.role.name, "CUSTOMER");
  const forbidden = await transport.send({
    method: "GET",
    path: "/api/v1/orders/my-restaurant",
    headers: { Authorization: `Bearer ${login.access_token}` },
  });
  assert.equal(forbidden.status, 403);
});

test("two owners, page 2, stable sorting, exact filters, missing/foreign IDs and route methods", async () => {
  const { session, api } = setup();
  await session.login(A);
  const first = await api.orders.list({ page: 1, size: 2, sort: "id,asc" });
  const second = await api.orders.list({ page: 2, size: 2, sort: "id,asc" });
  assert.deepEqual(first.meta, { page: 1, pageSize: 2, total: 5, pages: 3 });
  assert.deepEqual(
    first.result.map((order) => order.id),
    [1001, 1002],
  );
  assert.deepEqual(
    second.result.map((order) => order.id),
    [1003, 1004],
  );
  assert.deepEqual(
    (
      await api.orders.list({
        filter: "orderStatus:'READY' or orderStatus:'PENDING'",
      })
    ).result
      .map((order) => order.orderStatus)
      .sort(),
    ["PENDING", "READY"],
  );
  await assert.rejects(api.orders.detail(2001), status(403));
  await assert.rejects(api.orders.detail(9999), status(404));
  await assert.rejects(api.orders.detail(Number("order-1001")), status(400));
  await assert.rejects(api.orders.list({ page: 0 }), status(400));
  await assert.rejects(api.orders.list({ size: 101 }), status(400));
  await assert.rejects(
    api.orders.list({ filter: "restaurantId:2" }),
    status(400),
  );
  assert.equal(
    (await api.orders.list({ filter: "orderStatus~'PENDING'" })).result[0]?.id,
    1001,
  );
  assert.equal(
    (await api.orders.list({ sort: "createdAt,desc" })).result[0]?.id,
    1005,
  );
  await assert.rejects(
    session.request({
      method: "POST",
      path: "/api/v1/orders/my-restaurant",
      decode: () => undefined,
    }),
    status(404),
  );
  await assert.rejects(
    session.request({
      method: "GET",
      path: "/api/v1/orders/my-restaurant-extra",
      decode: () => undefined,
    }),
    status(404),
  );
  const epoch = session.getSnapshot().epoch;
  await session.login(B);
  assert.ok(session.getSnapshot().epoch > epoch);
  assert.equal((await api.restaurant.getMine()).id, 2);
  assert.ok(
    (await api.orders.list()).result.every(
      (order) => order.restaurant.id === 2,
    ),
  );
});

test("responses are cloned, reset provides empty data and does not reuse old sessions", async () => {
  const { server, api, session } = setup();
  await session.login(A);
  const first = await api.orders.detail(1001);
  first.orderItems[0]!.dish.name = "modified by UI";
  assert.notEqual(
    (await api.orders.detail(1001)).orderItems[0]!.dish.name,
    "modified by UI",
  );
  server.reset({ emptyOrders: true });
  await assert.rejects(api.orders.list());
  await session.login(A);
  const empty = await api.orders.list();
  assert.equal(empty.meta.total, 0);
  assert.equal(empty.meta.pages, 0);
  assert.deepEqual(empty.result, []);
});

test("concurrent expired requests share one GET refresh, rotating cookies without bearer/body", async () => {
  const { session, server, api } = setup();
  await session.login(A);
  server.expireAccess(101);
  const results = await Promise.all([
    api.orders.list(),
    session.account(),
    api.restaurant.getMine(),
  ]);
  assert.equal(results.length, 3);
  const refresh = server.calls.filter((call) => call.path.endsWith("/refresh"));
  assert.equal(refresh.length, 1);
  assert.equal(refresh[0]!.method, "GET");
  assert.equal(refresh[0]!.hasAuthorization, false);
  assert.equal(refresh[0]!.hasCookie, true);
  assert.deepEqual(refresh[0]!.bodyKeys, []);
  assert.equal(session.getSnapshot().user!.id, 101);
  server.expireAccess(101);
  await session.account();
  assert.equal(
    server.calls.filter((call) => call.path.endsWith("/refresh")).length,
    2,
  );
});

test("late 401 for the old token does not launch another refresh", async () => {
  const server = new RestaurantMockServer();
  const base = createMockTransport(server);
  const held = deferred<void>();
  const started = deferred<void>();
  let once = true;
  const transport: Transport = {
    ...base,
    async send(request) {
      const response = await base.send(request);
      if (
        once &&
        request.path === "/api/v1/auth/account" &&
        response.status === 401
      ) {
        once = false;
        started.resolve();
        await held.promise;
      }
      return response;
    },
  };
  const session = new RestaurantSession(transport);
  const api = createRestaurantApi(session);
  await session.login(A);
  server.expireAccess(101);
  const late = session.account();
  await started.promise;
  await api.orders.list();
  held.resolve();
  await late;
  assert.equal(
    server.calls.filter((call) => call.path.endsWith("/refresh")).length,
    1,
  );
});

test(
  "refresh failure rejects all waiters and clears identity/cache without hanging",
  { timeout: 2000 },
  async () => {
    const { session, server, api } = setup();
    const cache = new QueryClient();
    const unbind = bindSessionCache(session, cache);
    await session.login(A);
    cache.setQueryData(
      ["auth-restaurant", session.getSnapshot().epoch, 101, "private"],
      { name: "private A" },
    );
    server.revoke(101);
    const results = await Promise.allSettled([
      session.account(),
      api.orders.list(),
      api.restaurant.getMine(),
    ]);
    assert.ok(results.every((result) => result.status === "rejected"));
    assert.equal(session.getSnapshot().user, null);
    assert.equal(cache.getQueryCache().getAll().length, 0);
    unbind();
    cache.clear();
  },
);

test("single-account replacement revokes the old client, while the new client remains valid", async () => {
  const server = new RestaurantMockServer();
  const old = setup(server);
  const replacement = setup(server);
  await old.session.login(A);
  await replacement.session.login(A);
  await assert.rejects(old.session.account());
  assert.equal(old.session.getSnapshot().status, "anonymous");
  assert.equal((await replacement.session.account()).user.id, 101);
});

test("successful old resource responses are discarded after account switch even if transport ignores abort", async () => {
  const { transport: base } = setup();
  const gate = deferred<void>();
  const started = deferred<void>();
  let held = true;
  const session = new RestaurantSession({
    ...base,
    async send(request) {
      const response = await base.send(request);
      if (held && request.path === "/api/v1/orders/my-restaurant") {
        held = false;
        started.resolve();
        await gate.promise;
      }
      return response;
    },
  });
  const api = createRestaurantApi(session);
  await session.login(A);
  const old = api.orders.list();
  const rejected = assert.rejects(old, canceled);
  await started.promise;
  await session.login(B);
  gate.resolve();
  await rejected;
  assert.ok(
    (await api.orders.list()).result.every(
      (order) => order.restaurant.id === 2,
    ),
  );
});

test("late login cannot overwrite a newer login and stale refresh cannot retry under B", async () => {
  const server = new RestaurantMockServer();
  const base = createMockTransport(server);
  const gate = deferred<void>();
  const started = deferred<void>();
  let holdLogin = true;
  const session = new RestaurantSession({
    ...base,
    async send(request) {
      const response = await base.send(request);
      if (holdLogin && request.path === "/api/v1/auth/login") {
        holdLogin = false;
        started.resolve();
        await gate.promise;
      }
      return response;
    },
  });
  const oldLogin = session.login(A);
  const rejected = assert.rejects(oldLogin, canceled);
  await started.promise;
  await session.login(B);
  gate.resolve();
  await rejected;
  assert.equal(session.getSnapshot().user!.id, 102);

  await session.login(A);
  server.expireAccess(101);
  server.enqueueFault({
    method: "GET",
    path: "/api/v1/auth/refresh",
    latencyMs: 100,
  });
  const oldAccount = session.account();
  const canceledAccount = assert.rejects(oldAccount, canceled);
  // Let the initial 401 dispatch the refresh before changing identity.
  await new Promise((resolve) => setTimeout(resolve, 10));
  await session.login(B);
  await canceledAccount;
  assert.equal((await session.account()).user.id, 102);
});

test("cache and mutation records are removed on switch; an in-flight A query cannot repopulate B", async () => {
  const { server, transport: base } = setup();
  const gate = deferred<void>();
  const started = deferred<void>();
  let once = true;
  const session = new RestaurantSession({
    ...base,
    async send(request) {
      const response = await base.send(request);
      if (once && request.path === "/api/v1/orders/my-restaurant") {
        once = false;
        started.resolve();
        await gate.promise;
      }
      return response;
    },
  });
  const api = createRestaurantApi(session);
  const cache = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const unbind = bindSessionCache(session, cache);
  await session.login(A);
  cache
    .getMutationCache()
    .build(cache, { mutationKey: ["auth-restaurant", 101, "write"] });
  const aKey = [
    "auth-restaurant",
    session.getSnapshot().epoch,
    101,
    1,
    "orders",
  ];
  const pending = cache.fetchQuery({
    queryKey: aKey,
    queryFn: ({ signal }) => api.orders.list({}, signal),
  });
  const settled = pending.then(
    () => "success",
    () => "canceled",
  );
  await started.promise;
  await session.login(B);
  gate.resolve();
  assert.equal(await settled, "canceled");
  assert.equal(cache.getQueryData(aKey), undefined);
  assert.equal(cache.getMutationCache().getAll().length, 0);
  const bKey = [
    "auth-restaurant",
    session.getSnapshot().epoch,
    102,
    2,
    "orders",
  ];
  const b = await cache.fetchQuery({
    queryKey: bKey,
    queryFn: ({ signal }) => api.orders.list({}, signal),
  });
  assert.ok(b.result.every((order) => order.restaurant.id === 2));
  assert.equal(
    server.calls.filter((call) => call.path === "/api/v1/auth/login").length,
    2,
  );
  unbind();
  cache.clear();
});

test("503 and malformed success stay failures without falling back or clearing a valid session", async () => {
  const { session, server, api } = setup();
  await session.login(A);
  server.enqueueFault({
    method: "GET",
    path: "/api/v1/orders/my-restaurant",
    status: 503,
  });
  await assert.rejects(api.orders.list(), status(503));
  assert.equal(session.getSnapshot().user!.id, 101);
  server.enqueueFault({
    method: "GET",
    path: "/api/v1/orders/my-restaurant",
    response: { status: 200, headers: {}, body: { data: [] } },
  });
  await assert.rejects(api.orders.list(), /unexpected answer/);
  assert.equal((await api.orders.list()).meta.total, 5);
});

test("timeout after committed logout does not replay the command or retain local identity", async () => {
  const { session, server, api } = setup();
  await session.login(A);
  server.enqueueFault({
    method: "POST",
    path: "/api/v1/auth/logout",
    timeoutAfterCommit: true,
  });
  await assert.rejects(
    session.logout(),
    (error) =>
      error instanceof RestaurantApiError && error.code === "ETIMEDOUT",
  );
  assert.equal(session.getSnapshot().status, "anonymous");
  await assert.rejects(api.orders.list(), status(401));
  assert.equal(
    server.calls.filter((call) => call.path === "/api/v1/auth/logout").length,
    1,
  );
});

test("logout clears local identity even when remote logout fails, and 204 is supported", async () => {
  const { session, server } = setup();
  await session.login(A);
  server.enqueueFault({
    method: "POST",
    path: "/api/v1/auth/logout",
    status: 503,
  });
  const pending = session.logout();
  assert.equal(session.getSnapshot().user, null);
  await assert.rejects(pending, status(503));
  assert.equal(session.getSnapshot().status, "anonymous");
  await session.login(A);
  server.enqueueFault({
    method: "POST",
    path: "/api/v1/auth/logout",
    response: { status: 204, headers: {} },
  });
  await session.logout();
  assert.equal(session.getSnapshot().status, "anonymous");
});

test("kitchen/store writes use exact wire requests and failed writes preserve state", async () => {
  const { server, transport: base } = setup();
  const writes: HttpRequest[] = [];
  const session = new RestaurantSession({
    ...base,
    send(request) {
      if (request.method === "PATCH") writes.push(request);
      return base.send(request);
    },
  });
  const api = createRestaurantApi(session);
  await session.login(A);
  server.enqueueFault({
    method: "PATCH",
    path: "/api/v1/orders/1001/restaurant/reject",
    status: 503,
  });
  await assert.rejects(api.orders.reject(1001, "Hết món & trễ?"), status(503));
  assert.equal(writes[0]!.path, "/api/v1/orders/1001/restaurant/reject");
  assert.deepEqual(writes[0]!.body, { cancellationReason: "Hết món & trễ?" });
  assert.equal(writes[0]!.query, undefined);
  assert.equal((await api.orders.detail(1001)).orderStatus, "PENDING");
  server.enqueueFault({
    method: "POST",
    path: "/api/v1/restaurants/close",
    status: 503,
  });
  await assert.rejects(api.restaurant.setOpen(false), status(503));
  assert.equal((await api.restaurant.getMine()).status, "OPEN");
  assert.equal(
    server.calls.some((call) => call.path.endsWith("/refresh")),
    false,
  );
});

test("mock routing and query parsing do not depend on browser URL implementations", async () => {
  const url = Object.getOwnPropertyDescriptor(globalThis, "URL")!;
  const params = Object.getOwnPropertyDescriptor(
    globalThis,
    "URLSearchParams",
  )!;
  try {
    const unavailable = class {
      constructor() {
        throw new Error("Unavailable on native");
      }
    };
    Object.defineProperty(globalThis, "URL", {
      configurable: true,
      value: unavailable,
    });
    Object.defineProperty(globalThis, "URLSearchParams", {
      configurable: true,
      value: unavailable,
    });
    const { session, api } = setup();
    await session.login(A);
    const page = await api.orders.list({
      page: 2,
      size: 2,
      filter:
        "orderStatus:'PENDING' or orderStatus:'READY' or orderStatus:'PREPARING'",
      sort: "id,asc",
    });
    assert.equal(page.meta.page, 2);
    assert.deepEqual(
      page.result.map((order) => order.id),
      [1003],
    );
    assert.equal((await api.restaurant.getMine()).name, "Bếp Mẫu A");
  } finally {
    Object.defineProperty(globalThis, "URL", url);
    Object.defineProperty(globalThis, "URLSearchParams", params);
  }
});

test("the refresh cookie signs in again after a restart, until the server refuses it", async () => {
  const { server, transport, session } = setup();
  await session.login(A);
  // A new start of the app: only the cookies are left
  const restarted = new RestaurantSession(transport);
  assert.equal(await restarted.restore(), true);
  assert.equal(restarted.getSnapshot().user?.id, 101);
  server.revoke(101);
  const later = new RestaurantSession(transport);
  assert.equal(await later.restore(), false);
  assert.equal(later.getSnapshot().status, "anonymous");
});

test("the user the phone remembers is in at once, and what is asked for waits for the server", async () => {
  const { server, transport, session } = setup();
  const user = await session.login(A);
  const resumed = new RestaurantSession(transport);
  resumed.resume(user);
  assert.equal(resumed.getSnapshot().status, "authenticated");
  assert.equal((await resumed.account()).user.id, 101);
  server.revoke(101);
  const refused = new RestaurantSession(transport);
  refused.resume(user);
  await assert.rejects(refused.account());
  assert.equal(refused.getSnapshot().status, "anonymous");
});

test("a server out of reach ends no session", async () => {
  const { transport: base } = setup();
  let isOffline = false;
  const session = new RestaurantSession({
    ...base,
    async send(request) {
      if (isOffline) throw new RestaurantApiError("Could not reach the server.", 0, "ERR_NETWORK");
      return base.send(request);
    },
  });
  await session.login(A);
  isOffline = true;
  await assert.rejects(session.refresh());
  assert.equal(session.getSnapshot().status, "authenticated");
  isOffline = false;
  await session.refresh();
  assert.equal(session.getSnapshot().user?.id, 101);
});
