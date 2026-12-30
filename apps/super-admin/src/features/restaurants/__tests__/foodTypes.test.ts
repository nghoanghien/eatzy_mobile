import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Restaurant } from "@repo/types";
import { isTaken, slugOf } from "../foodTypes";
import { notKept } from "../store";

const TYPES = [
  { id: 1, name: "Gà Rán", slug: "ga-ran" },
  { id: 2, name: "Pizza", slug: "pizza" },
];

describe("food types", () => {
  it("makes an address from a name", () => {
    assert.equal(slugOf(" Đồ ăn vặt & Trà sữa "), "do-an-vat-tra-sua");
    assert.equal(slugOf("寿司", 5), "type-5");
  });
  it("does not take a name twice, but lets a type keep its own", () => {
    assert.ok(isTaken(TYPES, "gà rán"));
    assert.ok(!isTaken(TYPES, "gà rán", 1));
    assert.ok(!isTaken(TYPES, "Burger"));
  });
  it("tells when a server left the types of a store as they were", () => {
    const saved = (ids: number[]) => ({ restaurantTypes: ids.map((id) => ({ id })) }) as unknown as Restaurant;
    const asked = { restaurantTypes: [{ id: 2 }, { id: 1 }] };
    assert.deepEqual(notKept(asked, saved([1, 2])), []);
    assert.deepEqual(notKept(asked, saved([1])), ["food types"]);
    assert.deepEqual(notKept({}, saved([1])), []);
  });
});
