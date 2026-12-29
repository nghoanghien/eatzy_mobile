import type { Decoder } from "./contracts";
import { RestaurantApiError } from "./errors";
import { fail, integer, list, numeric, record, schema, strict, text } from "./schema";

// What the kitchen works with: ingredients, recipes, suppliers, shifts and opening hours. The server leaves a field that
// was never filled in as `null`, and often leaves it out.

export interface Ingredient {
  id: number;
  name: string;
  /** `g`, `ml`, `cái`. */
  unit: string;
  unitCost: number;
  shelfLifeDays: number | null;
  packSize: number | null;
  minOrderQty: number | null;
  supplierId: number | null;
  safetyDays: number | null;
  active: boolean;
}
/** Without `id`: a new one. The server writes the whole row, so nothing may be left out. */
export type IngredientWrite = Omit<Ingredient, "id"> & { id?: number };

export interface Stock {
  ingredientId: number;
  onHandQty: number;
  lastStocktakeAt: string | null;
  updatedAt: string | null;
}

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

/** `receipts`: came in. `stocktakes`: counted, and that is what is there now. `waste`: thrown away. */
export type StockMove = "receipts" | "stocktakes" | "waste";
export interface StockMoveWrite {
  ingredientId: number;
  qty: number;
  unitCost?: number;
  note?: string;
}

export interface RecipeLine {
  dishId: number;
  ingredientId: number;
  qtyPerPortion: number;
  /** 0.1 is 10%. */
  wastePct: number;
}
export type RecipeLineWrite = Omit<RecipeLine, "dishId">;

export interface Variance {
  ingredientId: number;
  name: string;
  theoretical: number;
  actual: number;
  /** Below zero: less than there should be. */
  diff: number;
  /** Of what was used; above zero is a loss. */
  diffRate: number;
}

export interface DishOps {
  dishId: number;
  name: string;
  price: number;
  costPrice: number | null;
  perishability: string | null;
  prepTimeMinutes: number | null;
  maxDailyQty: number | null;
}
export type DishOpsPatch = Partial<Pick<DishOps, "costPrice" | "perishability" | "prepTimeMinutes" | "maxDailyQty">>;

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
const maybe = (value: unknown) => (isNone(value) ? null : numeric(value));
const maybeWords = (value: unknown) => (isNone(value) ? null : text(value));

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

export const decodeIngredient: Decoder<Ingredient> = (value) => {
  const row = record(value);
  return {
    id: integer(row.id, 1),
    name: words(row.name),
    unit: words(row.unit),
    unitCost: amount(row.unitCost),
    shelfLifeDays: maybe(row.shelfLifeDays),
    packSize: maybe(row.packSize),
    minOrderQty: maybe(row.minOrderQty),
    supplierId: maybe(row.supplierId),
    safetyDays: maybe(row.safetyDays),
    active: row.active !== false,
  };
};
export const decodeIngredients = each(decodeIngredient);

export const decodeStocks = each<Stock>((value) => {
  const row = record(value);
  return {
    ingredientId: integer(row.ingredientId, 1),
    onHandQty: amount(row.onHandQty),
    lastStocktakeAt: maybeWords(row.lastStocktakeAt),
    updatedAt: maybeWords(row.updatedAt),
  };
});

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

export const decodeRecipes = each<RecipeLine>((value) => {
  const row = record(value);
  return {
    dishId: integer(row.dishId, 1),
    ingredientId: integer(row.ingredientId, 1),
    qtyPerPortion: amount(row.qtyPerPortion),
    wastePct: amount(row.wastePct),
  };
});

export const decodeVariances = each<Variance>((value) => {
  const row = record(value);
  return {
    ingredientId: integer(row.ingredientId, 1),
    name: words(row.name),
    theoretical: amount(row.theoretical),
    actual: amount(row.actual),
    diff: amount(row.diff),
    diffRate: amount(row.diffRate),
  };
});

export const decodeDishOps: Decoder<DishOps> = (value) => {
  const row = record(value);
  return {
    dishId: integer(row.dishId, 1),
    name: words(row.name),
    price: amount(row.price),
    costPrice: maybe(row.costPrice),
    perishability: maybeWords(row.perishability),
    prepTimeMinutes: maybe(row.prepTimeMinutes),
    maxDailyQty: maybe(row.maxDailyQty),
  };
};
export const decodeDishOpsList = each(decodeDishOps);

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
const whole = (value: unknown, message: string) => {
  if (isNone(value)) return null;
  const number = numeric(value);
  if (!Number.isInteger(number) || number < 0) fail(message);
  return number;
};
const named = (value: unknown, message: string) => {
  const name = text(value).trim();
  if (!name) fail(message);
  return name;
};

export const ingredientSchema = schema<IngredientWrite>((input) => {
  const row = strict(input, [
    "id",
    "name",
    "unit",
    "unitCost",
    "shelfLifeDays",
    "packSize",
    "minOrderQty",
    "supplierId",
    "safetyDays",
    "active",
  ]);
  return {
    ...(row.id === undefined ? {} : { id: integer(row.id, 1) }),
    name: named(row.name, "Enter the name of the ingredient."),
    unit: named(row.unit, "Choose a unit."),
    unitCost: above(row.unitCost, 0, "The cost cannot be below zero."),
    shelfLifeDays: whole(row.shelfLifeDays, "The shelf life is a whole number of days."),
    packSize: whole(row.packSize, "The pack size is a whole number."),
    minOrderQty: whole(row.minOrderQty, "The smallest order is a whole number."),
    supplierId: isNone(row.supplierId) ? null : integer(row.supplierId, 1),
    safetyDays: whole(row.safetyDays, "The safety days are a whole number."),
    active: row.active !== false,
  };
});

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

/** Only a count may be zero. */
export const stockMoveSchema = (move: StockMove) =>
  schema<StockMoveWrite>((input) => {
    const row = strict(input, ["ingredientId", "qty", "unitCost", "note"]);
    const qty = above(row.qty, 0, "The amount cannot be below zero.");
    if (qty === 0 && move !== "stocktakes") fail("Enter an amount.");
    return {
      ingredientId: integer(row.ingredientId, 1),
      qty,
      ...(row.unitCost === undefined ? {} : { unitCost: above(row.unitCost, 0, "The cost cannot be below zero.") }),
      ...(row.note === undefined ? {} : { note: text(row.note).trim() }),
    };
  });

export const recipeSchema = schema<RecipeLineWrite[]>((input) => {
  const seen = new Set<number>();
  return list(input).map((value) => {
    const row = strict(value, ["ingredientId", "qtyPerPortion", "wastePct"]);
    const ingredientId = integer(row.ingredientId, 1);
    if (seen.has(ingredientId)) fail("An ingredient is in the recipe twice.");
    seen.add(ingredientId);
    const qtyPerPortion = numeric(row.qtyPerPortion);
    if (qtyPerPortion <= 0) fail("Every ingredient needs an amount.");
    const wastePct = numeric(row.wastePct);
    if (wastePct < 0 || wastePct >= 1) fail("The waste is between 0 and 99%.");
    return { ingredientId, qtyPerPortion, wastePct };
  });
});

export const dishOpsSchema = schema<DishOpsPatch>((input) => {
  const row = strict(input, ["costPrice", "perishability", "prepTimeMinutes", "maxDailyQty"]);
  const patch: DishOpsPatch = {};
  if (!isNone(row.costPrice)) patch.costPrice = above(row.costPrice, 0, "The cost cannot be below zero.");
  if (!isNone(row.perishability)) {
    const keeps = text(row.perishability);
    if (!["HIGH", "MEDIUM", "LOW"].includes(keeps)) fail("Choose how long it keeps.");
    patch.perishability = keeps;
  }
  if (!isNone(row.prepTimeMinutes)) patch.prepTimeMinutes = integer(row.prepTimeMinutes);
  if (!isNone(row.maxDailyQty)) patch.maxDailyQty = integer(row.maxDailyQty);
  return patch;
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
