import assert from "node:assert/strict";
import test from "node:test";
import {
  decodeMenuDish as decodeDish,
  decodeMenuTree,
  groupsToWrite,
  dishCreateSchema,
  dishUpdateSchema,
} from "../menu";

const dish = {
  id: 1,
  name: "Món mẫu",
  description: "",
  price: 0,
  imageUrl: "",
  availabilityQuantity: 0,
  menuOptionGroups: [
    {
      id: 2,
      name: "Độ cay",
      minChoices: 0,
      maxChoices: 0,
      menuOptions: [
        { id: 3, name: "Không cay", priceAdjustment: 0, isAvailable: false },
      ],
    },
  ],
};
test("menu decodes category tree and maps persisted IDs, zero and false without defaults", () => {
  assert.equal(
    decodeMenuTree({
      id: 1,
      name: "A",
      dishes: [{ id: 2, name: "Món", dishes: [dish] }],
    }).dishes[0]?.dishes[0]?.id,
    1,
  );
  const groups = groupsToWrite(decodeDish(dish).menuOptionGroups!);
  assert.deepEqual(groups[0], {
    id: 2,
    groupName: "Độ cay",
    minChoices: 0,
    maxChoices: 0,
    menuOptions: [
      { id: 3, name: "Không cay", priceAdjustment: 0, isAvailable: false },
    ],
  });
  assert.equal(
    "minChoices" in
      groupsToWrite([{ id: 4, name: "Khác", menuOptions: [] }])[0]!,
    false,
  );
  assert.throws(() => decodeDish({ ...dish, availabilityQuantity: -1 }));
  assert.throws(() =>
    decodeDish({
      ...dish,
      menuOptionGroups: [
        {
          ...dish.menuOptionGroups[0],
          menuOptions: [{ id: 3, name: "A", priceAdjustment: 0 }],
        },
      ],
    }),
  );
});
test("dish schema accepts zero stock/options but rejects invalid limits and unknown write flags", () => {
  const input = {
    name: "Món mới",
    description: "",
    price: 0,
    imageUrl: "",
    availabilityQuantity: 0,
    restaurant: { id: 1 },
    category: { id: 2 },
    menuOptionGroups: groupsToWrite(decodeDish(dish).menuOptionGroups ?? []),
  };
  assert.equal(dishCreateSchema.safeParse(input).success, true);
  assert.equal(
    dishCreateSchema.safeParse({ ...input, isAvailable: false }).success,
    false,
  );
  assert.equal(
    dishCreateSchema.safeParse({ ...input, availabilityQuantity: 0.5 }).success,
    false,
  );
  assert.equal(
    dishCreateSchema.safeParse({
      ...input,
      menuOptionGroups: [
        {
          id: null,
          groupName: "A",
          minChoices: 2,
          maxChoices: 1,
          menuOptions: [],
        },
      ],
    }).success,
    false,
  );
  assert.deepEqual(
    dishUpdateSchema.parse({ id: 1, restaurantId: 1, availabilityQuantity: 0 }),
    { id: 1, restaurantId: 1, availabilityQuantity: 0 },
  );
});
