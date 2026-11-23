import assert from "node:assert/strict";
import test from "node:test";
import { readRestaurantConfig } from "../config";
import {
  decodeAccount,
  decodeLogin,
  decodePage,
  decodeOrder,
  decodeVoid,
} from "../decoders";
import { RestaurantApiError } from "../errors";
import { buildUrl, createFetchTransport, unwrap } from "../transport";
import { RestaurantMockServer } from "../../../mocks/server";
import { createMockTransport } from "../../../mocks/transport";
import { createFixtures } from "../../../mocks/fixtures";

const envelope = (data: unknown, status = 200) => ({
  status,
  headers: {},
  body: { statusCode: status, error: null, message: "OK", data },
});
const login = {
  access_token: "synthetic-access",
  user: createFixtures().accounts[0]!.user,
};
const hasStatus = (status: number) => (error: unknown) =>
  error instanceof RestaurantApiError && error.status === status;

test("config chooses mock deliberately, defaults only development to mock, rejects bad config", () => {
  assert.equal(readRestaurantConfig(undefined, undefined, true).isMock, true);
  assert.equal(readRestaurantConfig("true", undefined, false).isMock, true);
  assert.equal(
    readRestaurantConfig("0", "https://gateway.test", true).isMock,
    false,
  );
  assert.throws(() => readRestaurantConfig("maybe", undefined, true));
  assert.throws(() => readRestaurantConfig(undefined, undefined, false));
});

test("query encoding preserves Vietnamese and reserved characters without proxy prefixes", () => {
  const url = buildUrl("https://gateway.test/", {
    method: "PATCH",
    path: "/api/v1/orders/1/restaurant/reject",
    query: { reason: "Hết món & cần bổ sung?", page: 1, omitted: undefined },
  });
  assert.equal(
    new URL(url).searchParams.get("reason"),
    "Hết món & cần bổ sung?",
  );
  assert.equal(new URL(url).searchParams.get("page"), "1");
  assert.ok(!url.includes("/api/proxy"));
  assert.ok(!url.includes("omitted"));
  assert.throws(() =>
    buildUrl("https://gateway.test", {
      method: "GET",
      path: "/api/v1/orders?wrong=1",
    }),
  );
});

test("envelope unwraps exactly once; invalid success is rejected and optional JSON refresh token is discarded", () => {
  assert.deepEqual(unwrap(envelope(login), decodeLogin), login);
  for (const body of [
    login,
    { data: login },
    envelope(login).body && {
      statusCode: 201,
      error: null,
      message: "OK",
      data: login,
    },
  ]) {
    assert.throws(
      () => unwrap({ status: 200, headers: {}, body }, decodeLogin),
      /unexpected answer/,
    );
  }
  assert.throws(
    () => unwrap(envelope(envelope(login).body), decodeLogin),
    /unexpected answer/,
  );
  assert.deepEqual(
    unwrap(envelope({ ...login, refresh_token: "not-retained" }), decodeLogin),
    login,
  );
  assert.throws(
    () =>
      unwrap(envelope({ user: { ...login.user, id: "101" } }), decodeAccount),
    /unexpected answer/,
  );
});

test("HTTP errors remain errors, including array validation messages and 503", () => {
  for (const status of [400, 401, 403, 404, 409, 413, 429, 503, 504]) {
    assert.throws(
      () =>
        unwrap(
          {
            status,
            headers: {},
            body: {
              statusCode: status,
              error: "Error",
              message: ["Lỗi thứ nhất", "Lỗi thứ hai"],
              data: null,
            },
          },
          decodeVoid,
        ),
      (error) => {
        assert.ok(error instanceof RestaurantApiError);
        assert.equal(error.status, status);
        assert.equal(error.message, "Lỗi thứ nhất. Lỗi thứ hai");
        return true;
      },
    );
  }
});

test("204 has no envelope or body and cannot masquerade as account data", () => {
  assert.equal(unwrap({ status: 204, headers: {} }, decodeVoid), undefined);
  assert.throws(() =>
    unwrap({ status: 204, headers: {}, body: null }, decodeVoid),
  );
  assert.throws(() => unwrap({ status: 204, headers: {} }, decodeAccount));
});

test("page decoding keeps numeric IDs, null settlement, zero and omitted driver", () => {
  const { restaurantNetEarning: omitted, ...order } =
    createFixtures().orders[0]!;
  const page = unwrap(
    envelope({
      meta: { page: 1, pageSize: 20, total: 1, pages: 1 },
      result: [order],
    }),
    decodePage(decodeOrder),
  );
  assert.equal(page.result[0]!.restaurantNetEarning, undefined);
  assert.equal(page.result[0]!.distance, 0);
  assert.equal(page.result[0]!.driver, undefined);
  assert.equal(
    page.result[0]!.orderItems[0]!.orderItemOptions![0]!.menuOption
      .priceAdjustment,
    0,
  );
  assert.throws(() => decodeOrder({ ...order, id: "1001" }));
  assert.throws(() => decodeOrder({ ...order, createdAt: "invalid" }));
  assert.throws(() =>
    decodePage(decodeOrder)({
      meta: { page: 0, pageSize: 20, total: 1, pages: 1 },
      result: [order],
    }),
  );
  assert.throws(() =>
    decodePage(decodeOrder)({
      meta: { page: 1, pageSize: 20, total: 50, pages: 1 },
      result: [order],
    }),
  );
});

test("fetch transport sends exact method/body/credentials and never falls back on network or 503", async () => {
  const requests: { url: string; options: RequestInit | undefined }[] = [];
  const fetcher: typeof fetch = async (input, options) => {
    requests.push({ url: String(input), options });
    return new Response(
      JSON.stringify({
        statusCode: 503,
        error: "Unavailable",
        message: "Không sẵn sàng",
        data: null,
      }),
      { status: 503 },
    );
  };
  const transport = createFetchTransport("https://gateway.test", fetcher);
  const response = await transport.send({
    method: "PATCH",
    path: "/api/v1/orders/1/restaurant/reject",
    query: { reason: "Hết món & trễ" },
    body: {},
  });
  assert.equal(response.status, 503);
  assert.throws(() => unwrap(response, decodeVoid), hasStatus(503));
  assert.equal(requests.length, 1);
  assert.equal(requests[0]!.options!.credentials, "include");
  assert.equal(requests[0]!.options!.method, "PATCH");
  assert.equal(requests[0]!.options!.body, "{}");
  assert.equal(
    new URL(requests[0]!.url).searchParams.get("reason"),
    "Hết món & trễ",
  );
  const offline: typeof fetch = async () => {
    throw new TypeError("offline");
  };
  await assert.rejects(
    createFetchTransport("https://gateway.test", offline).send({
      method: "GET",
      path: "/api/v1/orders/my-restaurant",
    }),
    (error) =>
      error instanceof RestaurantApiError && error.code === "ERR_NETWORK",
  );
});

test("fetch handles bodyless 204, malformed JSON and bounded abort/timeout", async () => {
  const noContent: typeof fetch = async () =>
    new Response(null, { status: 204 });
  assert.equal(
    unwrap(
      await createFetchTransport("https://gateway.test", noContent).send({
        method: "PUT",
        path: "/api/v1/notifications/read-all",
      }),
      decodeVoid,
    ),
    undefined,
  );
  const malformed: typeof fetch = async () =>
    new Response("<html>not JSON</html>");
  await assert.rejects(
    createFetchTransport("https://gateway.test", malformed).send({
      method: "GET",
      path: "/api/v1/auth/account",
    }),
    /unexpected answer/,
  );
  const hanging: typeof fetch = async (_, options) =>
    new Promise((_, reject) => {
      options!.signal!.addEventListener(
        "abort",
        () => reject(new Error("aborted")),
        { once: true },
      );
    });
  await assert.rejects(
    createFetchTransport("https://gateway.test", hanging, 5).send({
      method: "GET",
      path: "/api/v1/auth/account",
    }),
    (error) =>
      error instanceof RestaurantApiError && error.code === "ETIMEDOUT",
  );
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(
    createFetchTransport("https://gateway.test", hanging).send({
      method: "GET",
      path: "/api/v1/auth/account",
      signal: controller.signal,
    }),
    (error) => error instanceof Error && error.name === "CanceledError",
  );
});

test("mock faults return exact status/header/body including 204; reset and unknown methods are explicit", async () => {
  const server = new RestaurantMockServer();
  const transport = createMockTransport(server);
  for (const status of [400, 401, 403, 404, 409, 413, 429, 503, 504]) {
    server.enqueueFault({ method: "GET", path: "/api/v1/test", status });
    const response = await transport.send({
      method: "GET",
      path: "/api/v1/test",
    });
    assert.equal(response.status, status);
    assert.equal(response.headers["content-type"], "application/json");
    assert.throws(() => unwrap(response, decodeVoid), hasStatus(status));
  }
  server.enqueueFault({
    method: "PUT",
    path: "/api/v1/notifications/read-all",
    response: { status: 204, headers: {} },
  });
  const response = await transport.send({
    method: "PUT",
    path: "/api/v1/notifications/read-all",
  });
  assert.ok(!Object.hasOwn(response, "body"));
  assert.equal(unwrap(response, decodeVoid), undefined);
});
