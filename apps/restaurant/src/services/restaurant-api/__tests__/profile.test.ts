import assert from "node:assert/strict";
import test from "node:test";
import { QueryClient } from "@tanstack/react-query";
import { setupMenu, status } from "./menu.helpers";
import { logoutAtEpoch } from "../../../features/profile/logout";
import { bindSessionCache } from "../../../features/auth/utils/session-cache";
test("profile logout removes private queries and identity before waiting for server", async () => {
  const { server, session } = await setupMenu();
  const client = new QueryClient();
  const unbind = bindSessionCache(session, client);
  client.setQueryData(
    ["auth-restaurant", session.getSnapshot().epoch, 101, "draft"],
    { name: "Private A" },
  );
  server.enqueueFault({
    method: "POST",
    path: "/api/v1/auth/logout",
    latencyMs: 50,
  });
  const request = logoutAtEpoch(session, session.getSnapshot().epoch);
  assert.equal(session.getSnapshot().user, null);
  assert.equal(client.getQueryCache().getAll().length, 0);
  await request;
  assert.equal(session.getSnapshot().status, "anonymous");
  unbind();
  client.clear();
});
test("late A logout callback cannot log out B or clear B's cache", async () => {
  const { api, session, server } = await setupMenu();
  const client = new QueryClient();
  const unbind = bindSessionCache(session, client);
  const oldEpoch = session.getSnapshot().epoch;
  await session.login({
    username: "restaurant.b@example.test",
    password: "eatzy123",
  });
  client.setQueryData(
    ["auth-restaurant", session.getSnapshot().epoch, 102, "account"],
    { name: "B" },
  );
  assert.equal(await logoutAtEpoch(session, oldEpoch), false);
  assert.equal((await api.restaurant.getMine()).id, 2);
  assert.equal(client.getQueryCache().getAll().length, 1);
  assert.equal(
    server.calls.filter((call) => call.path === "/api/v1/auth/logout").length,
    0,
  );
  unbind();
  client.clear();
});
test("failed server logout still clears local session and account remains read-only", async () => {
  const { api, session, server } = await setupMenu();
  const account = await session.account();
  assert.equal(account.user.id, 101);
  server.enqueueFault({
    method: "POST",
    path: "/api/v1/auth/logout",
    status: 503,
  });
  await assert.rejects(
    logoutAtEpoch(session, session.getSnapshot().epoch),
    status(503),
  );
  assert.equal(session.getSnapshot().user, null);
  assert.equal(session.getSnapshot().status, "anonymous");
  await assert.rejects(api.restaurant.getMine());
});
