import assert from "node:assert/strict";
import test from "node:test";
import { setupMenu, status } from "./menu.helpers";
import {
  serializeSchedule,
  closedWeek,
} from "../../../features/store/schedule";
test("store PUT changes only allowed owner fields; GET returns persisted changes without altering status", async () => {
  const { api, session } = await setupMenu();
  const before = await api.restaurant.getMine();
  await api.restaurant.updateMine({
    name: "Quán đã đổi",
    description: "",
    contactPhone: "",
    latitude: 0,
    longitude: 0,
    avatarUrl: "https://example.test/photo.jpg",
    schedule: serializeSchedule(closedWeek()),
  });
  const after = await api.restaurant.getMine();
  assert.equal(after.name, "Quán đã đổi");
  assert.equal(after.latitude, 0);
  assert.equal(after.description, "");
  assert.equal(after.status, before.status);
  assert.equal(after.commissionRate, before.commissionRate);
  assert.deepEqual(after.owner, before.owner);
  await api.restaurant.setOpen(false);
  await api.restaurant.updateMine({ description: "Mới" });
  assert.equal((await api.restaurant.getMine()).status, "CLOSED");
  await session.login({
    username: "restaurant.b@example.test",
    password: "eatzy123",
  });
  const other = await api.restaurant.getMine();
  assert.equal(other.name, "Bếp Mẫu B");
  assert.equal(other.latitude, undefined);
  assert.equal(other.schedule, "invalid-schedule");
  await api.restaurant.updateMine({ name: "B đổi tên" });
  assert.equal((await api.restaurant.getMine()).schedule, "invalid-schedule");
});
test("store validates whole patch before mutation and rejects server-owned fields", async () => {
  const { api, session } = await setupMenu();
  const before = await api.restaurant.getMine();
  for (const forbidden of [
    { id: 2 },
    { owner: { id: 102 } },
    { status: "OPEN" },
    { slug: "bad" },
    { commissionRate: 0 },
    { email: "bad@example.test" },
  ])
    await assert.rejects(
      session.request({
        method: "PUT",
        path: "/api/v1/restaurants/my-restaurant",
        body: { name: "Không được lưu", ...forbidden },
        decode: (value) => value,
      }),
      status(400),
    );
  await assert.rejects(
    api.restaurant.updateMine({ name: "Không được lưu", schedule: "{}" }),
    status(400),
  );
  assert.equal((await api.restaurant.getMine()).name, before.name);
  await assert.rejects(
    session.request({
      method: "PUT",
      path: "/api/v1/users",
      body: { id: 101, name: "Không tự đổi account" },
      decode: (value) => value,
    }),
  );
  assert.equal((await session.account()).user.name, "Chủ quán A");
});
test("store timeout after commit is reconciled by GET without replay; 503 preserves prior state", async () => {
  const { api, server } = await setupMenu();
  server.enqueueFault({
    method: "PUT",
    path: "/api/v1/restaurants/my-restaurant",
    timeoutAfterCommit: true,
  });
  await assert.rejects(
    api.restaurant.updateMine({ description: "Server đã lưu" }),
  );
  assert.equal((await api.restaurant.getMine()).description, "Server đã lưu");
  assert.equal(server.calls.filter((call) => call.method === "PUT").length, 1);
  server.enqueueFault({
    method: "PUT",
    path: "/api/v1/restaurants/my-restaurant",
    status: 503,
  });
  await assert.rejects(
    api.restaurant.updateMine({ name: "Không lưu" }),
    status(503),
  );
  assert.equal((await api.restaurant.getMine()).name, "Bếp Mẫu A");
});
test("store write cannot migrate to a new account after session replacement", async () => {
  const { api, server, session } = await setupMenu();
  server.enqueueFault({
    method: "PUT",
    path: "/api/v1/restaurants/my-restaurant",
    latencyMs: 100,
  });
  const failure = assert.rejects(
    api.restaurant.updateMine({ name: "Draft cũ A" }),
  );
  await session.login({
    username: "restaurant.b@example.test",
    password: "eatzy123",
  });
  await failure;
  assert.equal((await api.restaurant.getMine()).name, "Bếp Mẫu B");
  assert.equal(server.calls.filter((call) => call.method === "PUT").length, 0);
});
