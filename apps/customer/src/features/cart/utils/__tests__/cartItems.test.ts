import assert from "node:assert/strict";
import { test } from "node:test";
import type { CartItem } from "@repo/types";
import { addCartItem } from "../cartItems";

const line = (id: number, dishId: number, quantity: number, options: number[] = []) =>
  ({
    id,
    dish: { id: dishId },
    quantity,
    cartItemOptions: options.map((option, i) => ({ id: id * 10 + i, menuOption: { id: option } })),
  }) as unknown as CartItem;

test("the same dish with the same options goes up in number", () => {
  const items = addCartItem([line(1, 7, 2, [3, 4])], 7, 1, [{ id: 4 }, { id: 3 }]);
  assert.equal(items.length, 1);
  assert.equal(items[0]?.quantity, 3);
});

test("the same dish with other options is a new line", () => {
  const items = addCartItem([line(1, 7, 2, [3])], 7, 1, [{ id: 4 }]);
  assert.deepEqual(items[1], { dish: { id: 7 }, quantity: 1, cartItemOptions: [{ menuOption: { id: 4 } }] });
  assert.equal(items[0]?.quantity, 2);
});

test("an option that comes twice counts once", () => {
  const items = addCartItem([], 7, 1, [{ id: 4 }, { id: 4 }]);
  assert.equal(items[0]?.cartItemOptions?.length, 1);
});
