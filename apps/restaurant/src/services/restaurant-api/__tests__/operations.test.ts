import assert from "node:assert/strict";
import test from "node:test";
import { RestaurantMockServer } from "../../../mocks/server";
import { createMockTransport } from "../../../mocks/transport";
import {
  LOW_PORTIONS,
  costOf,
  hoursFromWeek,
  lengthOf,
  portionsLeft,
  portionsOf,
  stateOf,
  wageOf,
  weekFromHours,
} from "../../../features/inventory/kitchen";
import { parseSchedule, serializeSchedule } from "../../../features/store/schedule";
import { createRestaurantApi } from "../api";
import { RestaurantApiError } from "../errors";
import { decodeOpeningHours, decodeSupplier } from "../ops";
import { RestaurantSession } from "../session";

const A = { username: "restaurant.a@example.test", password: "eatzy123" };
const B = { ...A, username: "restaurant.b@example.test" };
const refused = (error: unknown) => error instanceof RestaurantApiError && error.status === 400;

async function signedIn(account = A) {
  const server = new RestaurantMockServer(() => Date.parse("2026-12-26T04:00:00Z"));
  server.reset({ hasFullMenu: true });
  const session = new RestaurantSession(createMockTransport(server));
  await session.login(account);
  return { server, session, ...createRestaurantApi(session) };
}

test("stock: receiving adds, throwing away takes off, a count replaces", async () => {
  const { ops } = await signedIn();
  const [first] = await ops.stock();
  const now = async () => (await ops.stock()).find((row) => row.ingredientId === first!.ingredientId)!.onHandQty;
  const { ingredientId, onHandQty } = first!;
  await ops.moveStock("receipts", { ingredientId, qty: 500, unitCost: 130 });
  assert.equal(await now(), onHandQty + 500);
  await ops.moveStock("waste", { ingredientId, qty: 200, note: "Hỏng" });
  assert.equal(await now(), onHandQty + 300);
  await ops.moveStock("stocktakes", { ingredientId, qty: 0 });
  assert.equal(await now(), 0);
  await assert.rejects(ops.moveStock("receipts", { ingredientId, qty: 0 }), refused);
  await assert.rejects(ops.moveStock("waste", { ingredientId, qty: -1 }), refused);
});

test("stock: a store neither sees nor changes the kitchen of another", async () => {
  const { ops, session } = await signedIn();
  const [mine] = await ops.ingredients();
  await session.logout();
  await session.login(B);
  assert.ok((await ops.ingredients()).every(({ id }) => id !== mine!.id));
  await assert.rejects(ops.moveStock("receipts", { ingredientId: mine!.id, qty: 1 }), refused);
});

test("ingredients and suppliers: a new one gets its number, an edited one keeps it", async () => {
  const { ops } = await signedIn();
  const before = await ops.ingredients();
  const { id: _, ...fields } = before[0]!;
  const added = await ops.saveIngredient({ ...fields, name: " Hành lá " });
  assert.equal(added.name, "Hành lá");
  assert.equal((await ops.stock()).find((row) => row.ingredientId === added.id)?.onHandQty, 0);
  await ops.saveIngredient({ ...added, unitCost: 45 });
  const after = await ops.ingredients();
  assert.equal(after.length, before.length + 1);
  assert.equal(after.find(({ id }) => id === added.id)?.unitCost, 45);
  await assert.rejects(ops.saveIngredient({ ...fields, name: "  " }), refused);
  const supplier = { name: "Chợ đầu mối", phone: "", leadTimeDays: 0, orderCutoffTime: "", note: "" };
  assert.ok((await ops.saveSupplier(supplier)).id > 0);
  await assert.rejects(ops.saveSupplier({ ...supplier, orderCutoffTime: "25:00" }), refused);
});

test("recipes: the lines of one dish are replaced, those of the others stay", async () => {
  const { ops } = await signedIn();
  const before = await ops.recipes();
  const { dishId } = before[0]!;
  const others = before.filter((line) => line.dishId !== dishId).length;
  const [one, two] = await ops.ingredients();
  await ops.saveRecipe(dishId, [{ ingredientId: one!.id, qtyPerPortion: 180, wastePct: 0.1 }]);
  assert.equal((await ops.recipes()).length, others + 1);
  const twice = { ingredientId: two!.id, qtyPerPortion: 10, wastePct: 0 };
  await assert.rejects(ops.saveRecipe(dishId, [twice, twice]), refused);
  await assert.rejects(ops.saveRecipe(dishId, [{ ...twice, qtyPerPortion: 0 }]), refused);
  assert.equal((await ops.saveDish(dishId, { costPrice: 21000, perishability: "LOW" })).costPrice, 21000);
  await assert.rejects(ops.saveDish(dishId, { perishability: "NEVER" }), refused);
});

test("shifts and days off are written as they are read", async () => {
  const { ops } = await signedIn();
  const shift = {
    dayOfWeek: 6,
    startTime: "18:00",
    endTime: "02:00",
    role: "KITCHEN",
    headcount: 2,
    hourlyWage: 30000,
  };
  assert.deepEqual(await ops.saveShifts([shift]), [shift]);
  assert.deepEqual(await ops.shifts(), [shift]);
  await assert.rejects(ops.saveShifts([{ ...shift, endTime: "18:00" }]), refused);
  const closure = await ops.addClosure({ closureDate: "2027-02-05", reason: " Tết " });
  assert.equal(closure.reason, "Tết");
  await ops.removeClosure(closure.id);
  assert.ok((await ops.closures()).every(({ id }) => id !== closure.id));
  await assert.rejects(ops.addClosure({ closureDate: "05/02/2027", reason: "" }), refused);
});

test("the kitchen: portions, costs and what runs low", async () => {
  const { ops } = await signedIn();
  const ingredients = new Map((await ops.ingredients()).map((row) => [row.id, row]));
  const [meat, rice] = [...ingredients.values()].map((row) => ({ ...row, unitCost: row.id === 1001 ? 100 : 20 }));
  const known = new Map([meat!, rice!].map((row) => [row.id, row]));
  const lines = [
    { ingredientId: meat!.id, qtyPerPortion: 100, wastePct: 0.1 },
    { ingredientId: rice!.id, qtyPerPortion: 200, wastePct: 0 },
  ];
  assert.equal(Math.round(costOf(lines, known)), 15000);
  const stock = (ingredientId: number, onHandQty: number) =>
    [ingredientId, { ingredientId, onHandQty, lastStocktakeAt: null, updatedAt: null }] as const;
  assert.equal(portionsOf(lines, new Map([stock(meat!.id, 1100), stock(rice!.id, 1100)])), 5);
  assert.equal(portionsOf(lines, new Map([stock(meat!.id, 1100)])), 0);
  assert.equal(portionsOf([], new Map()), null);
  const recipes = lines.map((line) => ({ ...line, dishId: 1 }));
  assert.equal(portionsLeft(rice!.id, 1000, recipes), 5);
  assert.equal(portionsLeft(999, 1000, recipes), null);
  assert.equal(stateOf(meat!, 0, 0), "out");
  assert.equal(stateOf(meat!, 10, LOW_PORTIONS - 1), "low");
  assert.equal(stateOf(meat!, 10, LOW_PORTIONS), "enough");
  assert.equal(stateOf({ ...meat!, packSize: 1000 }, 999, null), "low");
});

test("shifts past midnight are as long as they last", () => {
  const night = {
    dayOfWeek: 1,
    startTime: "18:00",
    endTime: "02:30",
    role: "KITCHEN",
    headcount: 2,
    hourlyWage: 10000,
  };
  assert.equal(lengthOf(night), 8.5);
  assert.equal(wageOf(night), 170000);
});

test("opening hours: the editor of the week and the server mean the same", () => {
  const rows = [
    { dayOfWeek: 1, openTime: "08:00", closeTime: "12:00" },
    { dayOfWeek: 1, openTime: "11:00", closeTime: "14:00" },
    { dayOfWeek: 7, openTime: "17:00", closeTime: "01:00" },
  ];
  const week = weekFromHours(rows);
  // Overlapping hours are one, and what is after midnight belongs to the next morning
  assert.deepEqual(week[0]!.shifts, [
    { open: "00:00", close: "01:00" },
    { open: "08:00", close: "14:00" },
  ]);
  assert.deepEqual(week[6]!.shifts, [{ open: "17:00", close: "24:00" }]);
  assert.equal(week[2]!.isOpen, false);
  const parsed = parseSchedule(serializeSchedule(week));
  assert.equal(parsed.kind, "valid");
  const written = hoursFromWeek(week);
  assert.deepEqual(written.at(-1), { dayOfWeek: 7, openTime: "17:00", closeTime: "00:00" });
  assert.deepEqual(weekFromHours(written), week);
});

test("the seconds and the gaps of the server are understood", () => {
  assert.deepEqual(decodeOpeningHours([{ dayOfWeek: 2, openTime: "08:00:00", closeTime: "22:00:00" }]), [
    { dayOfWeek: 2, openTime: "08:00", closeTime: "22:00" },
  ]);
  assert.deepEqual(decodeSupplier({ id: 4, name: "A", phone: null, orderCutoffTime: null, note: null }), {
    id: 4,
    name: "A",
    phone: "",
    leadTimeDays: 0,
    orderCutoffTime: "",
    note: "",
  });
});
