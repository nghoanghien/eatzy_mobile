import assert from "node:assert/strict";
import test from "node:test";
import { RestaurantMockServer } from "../../../mocks/server";
import { createMockTransport } from "../../../mocks/transport";
import { hoursFromWeek, lengthOf, wageOf, weekFromHours } from "../../../features/inventory/kitchen";
import { parseSchedule, serializeSchedule } from "../../../features/store/schedule";
import { createRestaurantApi } from "../api";
import { RestaurantApiError } from "../errors";
import { decodeOpeningHours, decodeSupplier } from "../ops";
import { RestaurantSession } from "../session";

const A = { username: "restaurant.a@example.test", password: "eatzy123" };
const refused = (error: unknown) => error instanceof RestaurantApiError && error.status === 400;

async function signedIn(account = A) {
  const server = new RestaurantMockServer(() => Date.parse("2026-12-26T04:00:00Z"));
  server.reset({ hasFullMenu: true });
  const session = new RestaurantSession(createMockTransport(server));
  await session.login(account);
  return { server, session, ...createRestaurantApi(session) };
}

test("suppliers: a new one gets its number, and the last time to order is a time", async () => {
  const { ops } = await signedIn();
  const supplier = { name: "Chợ đầu mối", phone: "", leadTimeDays: 0, orderCutoffTime: "", note: "" };
  assert.ok((await ops.saveSupplier(supplier)).id > 0);
  await assert.rejects(ops.saveSupplier({ ...supplier, orderCutoffTime: "25:00" }), refused);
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
