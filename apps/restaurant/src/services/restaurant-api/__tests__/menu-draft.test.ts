import assert from "node:assert/strict";
import test from "node:test";
import {
  draftFromDish,
  fieldsFromDraft,
  emptyDish,
} from "../../../features/menu/dishDraft";
test("dish draft preserves omitted limits, zero, false and persisted IDs; new IDs stay null", () => {
  const draft = draftFromDish({
    id: 1,
    name: "Món",
    description: "",
    price: 0,
    imageUrl: "",
    availabilityQuantity: 0,
    menuOptionGroups: [
      {
        id: 2,
        name: "Nhóm",
        minChoices: 0,
        menuOptions: [
          { id: 3, name: "A", priceAdjustment: 0, available: false },
        ],
      },
    ],
  });
  const fields = fieldsFromDraft(draft);
  assert.equal(fields.price, 0);
  assert.equal(fields.availabilityQuantity, 0);
  assert.deepEqual(fields.menuOptionGroups[0], {
    id: 2,
    groupName: "Nhóm",
    minChoices: 0,
    menuOptions: [{ id: 3, name: "A", priceAdjustment: 0, isAvailable: false }],
  });
  draft.groups[0]!.id = null;
  assert.equal(fieldsFromDraft(draft).menuOptionGroups[0]?.id, null);
  assert.throws(() => fieldsFromDraft({ ...draft, quantity: "" }));
  assert.throws(() => fieldsFromDraft({ ...draft, quantity: "1.2" }));
  assert.throws(() => fieldsFromDraft(emptyDish()));
  assert.throws(() =>
    draftFromDish({
      id: 1,
      name: "Món",
      description: "",
      price: 0,
      imageUrl: "",
      availabilityQuantity: 0,
      menuOptionGroupCount: 1,
    }),
  );
});
