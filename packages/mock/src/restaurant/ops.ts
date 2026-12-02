import type { HttpRequest } from "@repo/types/restaurant-contract/contracts";
import { RestaurantApiError } from "@repo/types/restaurant-contract/errors";
import {
  closureSchema,
  openingHoursSchema,
  shiftsSchema,
  supplierSchema,
  type Closure,
  type OpeningHours,
  type StaffShift,
  type Supplier,
} from "@repo/types/restaurant-contract/ops";
import { SAMPLE_SUPPLIERS } from "./sample";

const BASE = "/api/v1/restaurants/my";
const DAY = 86_400_000;
const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10);

interface Kitchen {
  suppliers: Supplier[];
  shifts: StaffShift[];
  hours: OpeningHours[];
  closures: Closure[];
}

function kitchenOf(owner: number, now: number): Kitchen {
  const at = (n: number) => owner * 1000 + n;
  const week = [1, 2, 3, 4, 5, 6, 7];
  return {
    suppliers: SAMPLE_SUPPLIERS.map((row) => ({
      id: at(row.at),
      name: row.name,
      phone: row.phone,
      leadTimeDays: row.days,
      orderCutoffTime: row.until,
      note: row.note,
    })),
    shifts: week.flatMap((dayOfWeek): StaffShift[] => [
      { dayOfWeek, startTime: "08:00", endTime: "15:00", role: "KITCHEN", headcount: 2, hourlyWage: 32000 },
      { dayOfWeek, startTime: "15:00", endTime: "22:00", role: "KITCHEN", headcount: 2, hourlyWage: 32000 },
      ...(dayOfWeek > 4
        ? [{ dayOfWeek, startTime: "17:00", endTime: "21:30", role: "PACKING", headcount: 1, hourlyWage: 26000 }]
        : []),
    ]),
    hours: week.slice(0, 6).flatMap((dayOfWeek) => [
      { dayOfWeek, openTime: "08:00", closeTime: "14:00" },
      { dayOfWeek, openTime: "16:30", closeTime: "22:00" },
    ]),
    closures: [
      { id: at(1), closureDate: isoDay(now + 4 * DAY), reason: "Nghỉ Tết Dương lịch" },
      { id: at(2), closureDate: isoDay(now + 23 * DAY), reason: "" },
    ],
  };
}

/** The suppliers and the shifts of each store, as the restaurant service keeps them. */
export class MockOps {
  private stores = new Map<number, Kitchen>();
  private nextId = 90_000;
  constructor(private readonly now: () => number) {}

  private of(owner: number) {
    let kitchen = this.stores.get(owner);
    if (!kitchen) {
      kitchen = kitchenOf(owner, this.now());
      this.stores.set(owner, kitchen);
    }
    return kitchen;
  }

  handle(request: HttpRequest, path: string, owner: number): { data: unknown } | undefined {
    if (!path.startsWith(`${BASE}/`)) return undefined;
    const kitchen = this.of(owner);
    const [area = "", part = "", id = ""] = path.slice(BASE.length + 1).split("/");
    const what = `${request.method} ${area === "inventory" ? part : area}`;
    const given = Number(area === "inventory" ? id : part);
    const { body } = request;

    switch (what) {
      case "GET suppliers":
        return { data: kitchen.suppliers };
      case "POST suppliers": {
        const { id: known, ...fields } = supplierSchema.parse(body);
        const saved = { ...fields, id: known ?? ++this.nextId };
        kitchen.suppliers = known
          ? kitchen.suppliers.map((item) => (item.id === known ? saved : item))
          : [...kitchen.suppliers, saved];
        return { data: saved };
      }
      case "GET shifts":
        return { data: kitchen.shifts };
      case "PUT shifts":
        kitchen.shifts = shiftsSchema.parse(body);
        return { data: kitchen.shifts };
      case "GET opening-hours":
        return { data: kitchen.hours };
      case "PUT opening-hours":
        kitchen.hours = openingHoursSchema.parse(body);
        return { data: kitchen.hours };
      case "GET closures":
        return { data: kitchen.closures };
      case "POST closures": {
        const saved = { ...closureSchema.parse(body), id: ++this.nextId };
        kitchen.closures.push(saved);
        return { data: saved };
      }
      case "DELETE closures":
        if (!kitchen.closures.some((item) => item.id === given))
          throw new RestaurantApiError("Không có ngày nghỉ này", 400);
        kitchen.closures = kitchen.closures.filter((item) => item.id !== given);
        return { data: null };
      default:
        return undefined;
    }
  }
}
