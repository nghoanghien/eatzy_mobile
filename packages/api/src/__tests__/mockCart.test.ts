import { test } from "node:test";
import assert from "node:assert/strict";
import { mockDb } from "@repo/mock";

const save = (cartItems: Parameters<typeof mockDb.saveOrUpdateCart>[0]["cartItems"]) =>
  mockDb.saveOrUpdateCart({ customer: { id: 1 }, restaurant: { id: 101 }, cartItems });

const cartOf101 = () => mockDb.getMyCarts().find((c) => c.restaurant.id === 101);

test("adding a dish leaves the others as they were, options priced in", () => {
  const before = cartOf101()!;
  const old = before.cartItems.map((ci) => ({ dish: { id: ci.dish.id }, quantity: ci.quantity }));
  const dishId = 1012;
  save([...old, { dish: { id: dishId }, quantity: 2, cartItemOptions: [{ menuOption: { id: 10120101 } }] }]);

  const after = cartOf101()!;
  assert.notEqual(after, before, "a new object, or the app does not see the change");
  assert.deepEqual(after.cartItems.slice(0, old.length), before.cartItems);
  const added = after.cartItems.at(-1)!;
  assert.equal(added.cartItemOptions?.[0]?.menuOption.name, "Trứng ốp la");
  assert.equal(added.totalPrice, (added.dish.price + 10000) * 2);
});

test("a new quantity replaces the old one, a dish left out is gone", () => {
  const [first] = cartOf101()!.cartItems;
  const unitPrice = first!.totalPrice / first!.quantity;
  save([{ dish: { id: first!.dish.id }, quantity: 5 }]);

  const items = cartOf101()!.cartItems;
  assert.equal(items.length, 1);
  assert.equal(items[0]!.quantity, 5);
  assert.equal(items[0]!.totalPrice, unitPrice * 5);
});

test("no dishes left: no cart", () => {
  save([]);
  assert.equal(cartOf101(), undefined);
});
