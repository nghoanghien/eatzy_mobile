import assert from "node:assert/strict";
import test from "node:test";
import { setupMenu, status } from "./menu.helpers";
import { groupsToWrite } from "../menu";
test("dish CRUD preserves options on stock patch and replaces child graph atomically", async () => {
  const { api } = await setupMenu();
  const before = await api.menu.dish(101);
  const hidden = await api.menu.updateDish({
    id: 101,
    restaurantId: 1,
    availabilityQuantity: 0,
  });
  assert.deepEqual(hidden.menuOptionGroups, before.menuOptionGroups);
  await assert.rejects(api.menu.deleteDish(101), status(409));
  const groups = groupsToWrite(before.menuOptionGroups!);
  await assert.rejects(
    api.menu.updateDish({
      id: 101,
      restaurantId: 1,
      name: "Sai",
      menuOptionGroups: [
        {
          ...groups[0]!,
          menuOptions: [{ id: 999, name: "Sai", priceAdjustment: 0 }],
        },
      ],
    }),
    status(400),
  );
  assert.equal((await api.menu.dish(101)).name, before.name);
  const created = await api.menu.createDish({
    name: "Món mới",
    description: "",
    price: 0,
    imageUrl: "",
    availabilityQuantity: 0,
    restaurant: { id: 1 },
    category: { id: 12 },
    menuOptionGroups: [
      {
        id: null,
        groupName: "Thêm",
        minChoices: 0,
        maxChoices: 0,
        menuOptions: [
          { id: null, name: "Không", priceAdjustment: 0, isAvailable: false },
        ],
      },
    ],
  });
  assert.ok(created.menuOptionGroups?.[0]?.id);
  assert.equal(
    (await api.menu.mine()).dishes
      .flatMap((category) => category.dishes)
      .find((dish) => dish.id === created.id)?.menuOptionGroups?.[0]
      ?.menuOptions[0]?.available,
    false,
  );
  assert.equal(
    (await api.menu.dishes(1)).some((dish) => dish.id === created.id),
    true,
  );
  await api.menu.updateDish({
    id: created.id,
    restaurantId: 1,
    categoryId: 11,
    menuOptionGroups: [],
  });
  assert.deepEqual((await api.menu.dish(created.id)).menuOptionGroups, []);
  await api.menu.deleteDish(created.id);
  await assert.rejects(api.menu.dish(created.id), status(404));
  await assert.rejects(
    api.menu.updateDish({ id: 201, restaurantId: 1, availabilityQuantity: 0 }),
    status(403),
  );
});
test("menu timeout after commit is read back without replay; wrong write shapes fail", async () => {
  const { api, server } = await setupMenu();
  server.enqueueFault({
    method: "PUT",
    path: "/api/v1/dishes",
    timeoutAfterCommit: true,
  });
  await assert.rejects(
    api.menu.updateDish({ id: 102, restaurantId: 1, availabilityQuantity: 5 }),
  );
  assert.equal((await api.menu.dish(102)).availabilityQuantity, 5);
  assert.equal(
    server.calls.filter(
      (call) => call.path === "/api/v1/dishes" && call.method === "PUT",
    ).length,
    1,
  );
  await assert.rejects(
    api.menu.createDish({
      name: "Sai",
      description: "",
      price: 1,
      imageUrl: "",
      availabilityQuantity: 0,
      restaurant: { id: 1 },
      category: { id: 21 },
    }),
    status(403),
  );
});
