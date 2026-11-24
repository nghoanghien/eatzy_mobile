import assert from "node:assert/strict";
import test from "node:test";
import { saveCategoryBatch } from "../../../features/menu/categoryBatch";
import { setupMenu } from "./menu.helpers";
import { uncertainWrite } from "../../../features/menu/writeGate";
test("category batch awaits independent rows, preserves partial success and strips temporary keys", async () => {
  const calls: unknown[] = [];
  const result = await saveCategoryBatch(
    [
      { key: "local", name: "Mới", displayOrder: 0 },
      { key: "12", id: 12, name: "Lỗi" },
    ],
    {
      create: async (data) => {
        calls.push(data);
        return { ...data, id: 42 };
      },
      update: async () => {
        throw new Error("409");
      },
    },
    () => {},
  );
  assert.deepEqual(calls, [{ name: "Mới", displayOrder: 0 }]);
  assert.equal(result[0]?.saved?.id, 42);
  assert.ok(result[1]?.error);
  assert.equal(result[1]?.saved, undefined);
});
test("identity guard prevents remaining batch requests after session changes", async () => {
  let current = true;
  let writes = 0;
  const result = await saveCategoryBatch(
    [
      { key: "a", name: "A" },
      { key: "b", name: "B" },
    ],
    {
      create: async (data) => {
        writes++;
        current = false;
        return { id: 1, ...data };
      },
      update: async () => {
        throw Error();
      },
    },
    () => {
      if (!current) throw Error("Canceled");
    },
  );
  assert.equal(writes, 1);
  assert.ok(result[1]?.error);
});

test("HTTP category batch keeps successful POST when sibling PUT fails and refetch exposes actual state", async () => {
  const { api, server } = await setupMenu();
  server.enqueueFault({
    method: "PUT",
    path: "/api/v1/dish-categories",
    status: 409,
  });
  const results = await saveCategoryBatch(
    [
      { key: "temp", name: "Tráng miệng" },
      { key: "11", id: 11, name: "Tên chưa lưu" },
    ],
    {
      create: (fields) => api.menu.createCategory(1, fields),
      update: (id, fields) => api.menu.updateCategory(1, id, fields),
    },
    () => {},
  );
  assert.ok(results[0]?.saved?.id);
  assert.ok(results[1]?.error);
  const categories = await api.menu.categories(1);
  assert.equal(
    categories.find((item) => item.id === results[0]?.saved?.id)?.name,
    "Tráng miệng",
  );
  assert.equal(categories.find((item) => item.id === 11)?.name, "Món chính");
});

test("timeout after category POST is uncertain, never treated as definitely unsaved or replayed", async () => {
  const { api, server } = await setupMenu();
  server.enqueueFault({
    method: "POST",
    path: "/api/v1/dish-categories",
    timeoutAfterCommit: true,
  });
  const results = await saveCategoryBatch(
    [{ key: "temp", name: "Đã tới server" }],
    {
      create: (fields) => api.menu.createCategory(1, fields),
      update: (id, fields) => api.menu.updateCategory(1, id, fields),
    },
    () => {},
  );
  assert.equal(uncertainWrite(results[0]?.error), true);
  assert.equal(results[0]?.saved, undefined);
  assert.equal(
    (await api.menu.categories(1)).filter(
      (item) => item.name === "Đã tới server",
    ).length,
    1,
  );
  assert.equal(
    server.calls.filter(
      (call) =>
        call.method === "POST" && call.path === "/api/v1/dish-categories",
    ).length,
    1,
  );
});
