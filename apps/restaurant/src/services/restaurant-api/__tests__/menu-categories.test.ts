import assert from "node:assert/strict";
import test from "node:test";
import { setupMenu, status } from "./menu.helpers";
test("category CRUD uses server IDs, rejects nonempty deletion and foreign owner", async () => {
  const { api, server, session } = await setupMenu();
  const created = await api.menu.createCategory(1, {
    name: "Mới",
    displayOrder: 0,
  });
  assert.ok(created.id > 0);
  assert.equal(server.calls.at(-1)?.bodyKeys.includes("id"), false);
  await api.menu.updateCategory(1, created.id, {
    name: "Đổi tên",
    displayOrder: 0,
  });
  assert.equal(
    (await api.menu.categories(1)).find((item) => item.id === created.id)?.name,
    "Đổi tên",
  );
  await assert.rejects(api.menu.deleteCategory(11), status(409));
  await assert.rejects(
    api.menu.updateCategory(1, 21, { name: "Sai" }),
    status(403),
  );
  await assert.rejects(
    session.request({
      method: "POST",
      path: "/api/v1/dish-categories",
      body: { id: "temp", name: "Sai", restaurant: { id: 1 } },
      decode: (value) => value,
    }),
    status(400),
  );
  await api.menu.deleteCategory(created.id);
  assert.equal(
    (await api.menu.categories(1)).some((item) => item.id === created.id),
    false,
  );
});
