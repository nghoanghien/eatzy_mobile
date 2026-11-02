import assert from "node:assert/strict";
import test from "node:test";
import { decodeRestaurant } from "../decoders";
import { createFixtures } from "../../../mocks/fixtures";
import {
  closedWeek,
  parseSchedule,
  serializeSchedule,
} from "../../../features/store/schedule";
test("store detail preserves missing/null/zero and server fields without fabricated coordinates", () => {
  const { id, name, slug, address, status } = createFixtures().restaurants[0]!;
  const base = { id, name, slug, address, status };
  assert.equal("latitude" in decodeRestaurant(base), false);
  const dto = decodeRestaurant({
    ...base,
    latitude: 0,
    longitude: 0,
    contactPhone: null,
    schedule: "invalid JSON",
    commissionRate: 0,
    reviewCount: 0,
  });
  assert.equal(dto.latitude, 0);
  assert.equal(dto.contactPhone, null);
  assert.equal(dto.schedule, "invalid JSON");
  assert.throws(() => decodeRestaurant({ ...base, latitude: 91 }));
  assert.throws(() => decodeRestaurant({ ...base, reviewCount: 0.5 }));
});
test("schedule has no invented defaults, keeps closed shifts and supports midnight/24:00", () => {
  assert.deepEqual(parseSchedule(undefined), { kind: "missing" });
  assert.equal(parseSchedule("{}").kind, "invalid");
  const days = closedWeek();
  days[0] = {
    day: "Thứ 2",
    isOpen: false,
    shifts: [{ open: "00:00", close: "24:00" }],
  };
  const parsed = parseSchedule(serializeSchedule(days));
  assert.equal(parsed.kind, "valid");
  if (parsed.kind === "valid") assert.equal(parsed.days[0]?.isOpen, false);
  assert.throws(() =>
    serializeSchedule([{ day: "A", isOpen: true, shifts: [] }]),
  );
  assert.throws(() =>
    serializeSchedule([
      {
        day: "A",
        isOpen: true,
        shifts: [
          { open: "10:00", close: "11:00" },
          { open: "10:30", close: "12:00" },
        ],
      },
    ]),
  );
  assert.throws(() =>
    serializeSchedule([
      { day: "A", isOpen: true, shifts: [{ open: "22:00", close: "08:00" }] },
    ]),
  );
});
