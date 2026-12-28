import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";

const MINUTE = 60_000;
const tokenFor = (iat: number, exp: number) =>
  `e30.${Buffer.from(JSON.stringify({ sub: "a?>~b@eatzy.test", iat, exp })).toString("base64url")}.x`;

let renewals = 0;
let turnedAway = 0;
let status = 200;
const server = createServer((request, response) => {
  const isRenewal = request.url === "/api/v1/auth/refresh";
  if (isRenewal) renewals++;
  const isLetIn = isRenewal ? status === 200 : request.headers.authorization === `Bearer ${tokenFor(1000, 1900)}`;
  if (!isRenewal && !isLetIn) turnedAway++;
  setTimeout(() => {
    response.writeHead(isLetIn ? 200 : isRenewal ? status : 401, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ data: isRenewal ? { access_token: tokenFor(1000, 1900) } : "rows" }));
  }, 30);
});

let api: typeof import("../http");
before(async () => {
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  process.env.EXPO_PUBLIC_API_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  api = await import("../http");
  api.setMockMode(false);
});
after(() => server.close());

test("a token is stale by its own length of life, whatever the clock of the phone says", () => {
  api.setAccessToken(null);
  assert.equal(api.isAccessTokenStale(), true);
  api.setAccessToken("no-token-at-all");
  assert.equal(api.isAccessTokenStale(), true);
  // 15 minutes, written long ago by the clock of the phone
  api.setAccessToken(tokenFor(1000, 1900));
  assert.equal(api.isAccessTokenStale(), false);
  assert.equal(api.isAccessTokenStale(Date.now() + 14 * MINUTE), false);
  assert.equal(api.isAccessTokenStale(Date.now() + 15 * MINUTE), true);
});

test("everybody who is turned away waits for the same renewal", async () => {
  api.setAccessToken("old");
  renewals = 0;
  const answers = await Promise.all([1, 2, 3].map((id) => api.http.get(`/api/v1/rows/${id}`)));
  assert.deepEqual(answers, [{ data: "rows" }, { data: "rows" }, { data: "rows" }]);
  assert.equal(renewals, 1);
  assert.equal(api.getAccessToken(), tokenFor(1000, 1900));
});

test("what is asked while the session is renewed waits for the token", async () => {
  api.setAccessToken(null);
  turnedAway = 0;
  const renewal = api.refreshAuthSession();
  assert.deepEqual(await api.http.get("/api/v1/rows/1"), { data: "rows" });
  assert.equal(turnedAway, 0);
  await renewal;
});

test("only a refusal ends the session, not a server in trouble", async () => {
  let ended = 0;
  const stop = api.onSessionEnd(() => ended++);
  api.setAccessToken("old");
  status = 503;
  await assert.rejects(api.refreshAuthSession());
  assert.equal(api.getAccessToken(), "old");
  assert.equal(ended, 0);
  status = 400;
  assert.equal(await api.refreshAuthSession(), null);
  assert.equal(api.getAccessToken(), null);
  assert.equal(ended, 1);
  stop();
});
