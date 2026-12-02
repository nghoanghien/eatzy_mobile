import type { Decoder } from "./contracts";
import { RestaurantApiError } from "./errors";
import { fail, integer, list, numeric, record, schema, strict, text } from "./schema";

// What the kitchen works with: suppliers, shifts and opening hours. The server leaves a field that
// was never filled in as `null`, and often leaves it out.

export interface Supplier {
  id: number;
  name: string;
  phone: string;
  leadTimeDays: number;
  /** `HH:mm`, or empty. */
  orderCutoffTime: string;
  note: string;
}
export type SupplierWrite = Omit<Supplier, "id"> & { id?: number };

export const SHIFT_ROLES = ["KITCHEN", "PACKING", "CASHIER"] as const;
export type ShiftRole = (typeof SHIFT_ROLES)[number];
export interface StaffShift {
  /** 1 is Monday, 7 is Sunday. */
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  role: string;
  headcount: number;
  hourlyWage: number;
}

export interface OpeningHours {
  dayOfWeek: number;
  openTime: string;
  /** Not later than `openTime`: on the next day. */
  closeTime: string;
}

export interface Closure {
  id: number;
  /** `YYYY-MM-DD` */
  closureDate: string;
  reason: string;
}

const isNone = (value: unknown): value is null | undefined => value === null || value === undefined;
const words = (value: unknown) => (isNone(value) ? "" : text(value));
const amount = (value: unknown) => (isNone(value) ? 0 : numeric(value));

const TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
/** The server also stores `08:00:00`. */
const time = (value: unknown) => {
  const short = text(value).slice(0, 5);
  if (!TIME.test(short) && short !== "24:00") fail("The time is not valid.");
  return short;
};
const weekday = (value: unknown) => {
  const day = integer(value, 1);
  if (day > 7) fail("The day is not valid.");
  return day;
};

const each =
  <T>(decode: Decoder<T>): Decoder<T[]> =>
  (value) =>
    list(value).map(decode);

export const decodeSupplier: Decoder<Supplier> = (value) => {
  const row = record(value);
  return {
    id: integer(row.id, 1),
    name: words(row.name),
    phone: words(row.phone),
    leadTimeDays: amount(row.leadTimeDays),
    orderCutoffTime: isNone(row.orderCutoffTime) || row.orderCutoffTime === "" ? "" : time(row.orderCutoffTime),
    note: words(row.note),
  };
};
export const decodeSuppliers = each(decodeSupplier);

export const decodeShifts = each<StaffShift>((value) => {
  const row = record(value);
  return {
    dayOfWeek: weekday(row.dayOfWeek),
    startTime: time(row.startTime),
    endTime: time(row.endTime),
    role: words(row.role),
    headcount: amount(row.headcount),
    hourlyWage: amount(row.hourlyWage),
  };
});

export const decodeOpeningHours = each<OpeningHours>((value) => {
  const row = record(value);
  return { dayOfWeek: weekday(row.dayOfWeek), openTime: time(row.openTime), closeTime: time(row.closeTime) };
});

export const decodeClosure: Decoder<Closure> = (value) => {
  const row = record(value);
  const closureDate = text(row.closureDate).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(closureDate)) fail("The date is not valid.");
  return { id: integer(row.id, 1), closureDate, reason: words(row.reason) };
};
export const decodeClosures = each(decodeClosure);

// ---- What is sent. The server checks next to nothing, so it is done here: a wrong row would spoil every forecast.

const above = (value: unknown, least: number, message: string) => {
  const number = numeric(value);
  if (number < least) fail(message);
  return number;
};
const named = (value: unknown, message: string) => {
  const name = text(value).trim();
  if (!name) fail(message);
  return name;
};

export const supplierSchema = schema<SupplierWrite>((input) => {
  const row = strict(input, ["id", "name", "phone", "leadTimeDays", "orderCutoffTime", "note"]);
  const cutoff = text(row.orderCutoffTime);
  if (cutoff && !TIME.test(cutoff)) fail("The last time to order is not valid.");
  return {
    ...(row.id === undefined ? {} : { id: integer(row.id, 1) }),
    name: named(row.name, "Enter the name of the supplier."),
    phone: text(row.phone).trim(),
    leadTimeDays: integer(row.leadTimeDays),
    orderCutoffTime: cutoff,
    note: text(row.note).trim(),
  };
});

export const shiftsSchema = schema<StaffShift[]>((input) =>
  list(input).map((value) => {
    const row = strict(value, ["dayOfWeek", "startTime", "endTime", "role", "headcount", "hourlyWage"]);
    const [startTime, endTime] = [text(row.startTime), text(row.endTime)];
    if (!TIME.test(startTime) || !TIME.test(endTime)) fail("The hours of a shift are not valid.");
    if (startTime === endTime) fail("A shift cannot end when it starts.");
    if (!SHIFT_ROLES.some((role) => role === row.role)) fail("Choose what the shift does.");
    return {
      dayOfWeek: weekday(row.dayOfWeek),
      startTime,
      endTime,
      role: text(row.role),
      headcount: integer(row.headcount, 1),
      hourlyWage: above(row.hourlyWage, 0, "The wage cannot be below zero."),
    };
  }),
);

export const openingHoursSchema = schema<OpeningHours[]>((input) =>
  list(input).map((value) => {
    const row = strict(value, ["dayOfWeek", "openTime", "closeTime"]);
    const [openTime, closeTime] = [text(row.openTime), text(row.closeTime)];
    if (!TIME.test(openTime) || !TIME.test(closeTime)) fail("The opening hours are not valid.");
    return { dayOfWeek: weekday(row.dayOfWeek), openTime, closeTime };
  }),
);

export const closureSchema = schema<Omit<Closure, "id">>((input) => {
  const row = strict(input, ["closureDate", "reason"]);
  const closureDate = text(row.closureDate);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(closureDate) || Number.isNaN(Date.parse(closureDate))) fail("Choose a day.");
  return { closureDate, reason: text(row.reason).trim() };
});

/** The first thing that is wrong, in words for the user. */
export function checked<T>(contract: { parse: (input: unknown) => T }, input: unknown): T {
  try {
    return contract.parse(input);
  } catch (error) {
    throw new RestaurantApiError(error instanceof Error ? error.message : "The data is not valid.", 400);
  }
}
