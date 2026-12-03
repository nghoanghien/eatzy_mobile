import type {
  Ingredient,
  OpeningHours,
  RecipeLine,
  RecipeLineWrite,
  StaffShift,
  Stock,
} from "../../services/restaurant-api/ops";
import { weekDays, type OpeningDay } from "../store/schedule";

/** With what gets lost on the way to the plate. */
export const needOf = ({ qtyPerPortion, wastePct }: RecipeLineWrite) => qtyPerPortion * (1 + wastePct);

export const costOf = (lines: readonly RecipeLineWrite[], ingredients: ReadonlyMap<number, Ingredient>) =>
  lines.reduce((sum, line) => sum + needOf(line) * (ingredients.get(line.ingredientId)?.unitCost ?? 0), 0);

/** How often the dish can still be cooked. `null` without a recipe. */
export function portionsOf(lines: readonly RecipeLineWrite[], stock: ReadonlyMap<number, Stock>): number | null {
  const real = lines.filter((line) => needOf(line) > 0);
  if (real.length === 0) return null;
  const each = real.map((line) => (stock.get(line.ingredientId)?.onHandQty ?? 0) / needOf(line));
  return Math.max(0, Math.floor(Math.min(...each)));
}

/** Below that many portions it is time to order. */
export const LOW_PORTIONS = 20;

/** Portions of the dish that takes the most of it. `null` when no recipe uses it. */
export function portionsLeft(ingredientId: number, onHand: number, recipes: readonly RecipeLine[]): number | null {
  const needs = recipes.filter((line) => line.ingredientId === ingredientId).map(needOf);
  const most = Math.max(0, ...needs);
  return most > 0 ? Math.max(0, Math.floor(onHand / most)) : null;
}

export type StockState = "out" | "low" | "enough";

export function stateOf(ingredient: Ingredient, onHand: number, portions: number | null): StockState {
  if (onHand <= 0) return "out";
  if (portions !== null) return portions < LOW_PORTIONS ? "low" : "enough";
  return ingredient.packSize && onHand < ingredient.packSize ? "low" : "enough";
}

const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/** In hours. One that ends before it starts goes on after midnight. */
export function lengthOf({ startTime, endTime }: Pick<StaffShift, "startTime" | "endTime">) {
  const minutes = minutesOf(endTime) - minutesOf(startTime);
  return (minutes > 0 ? minutes : minutes + 24 * 60) / 60;
}
export const wageOf = (shift: StaffShift) => lengthOf(shift) * shift.headcount * shift.hourlyWage;

const DAY = 24 * 60;
const timeAt = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** For the editor of the week, which knows no hours past midnight: those go to the next day. */
export function weekFromHours(rows: readonly OpeningHours[]): OpeningDay[] {
  const spans: [from: number, to: number][][] = weekDays.map(() => []);
  for (const { dayOfWeek, openTime, closeTime } of rows) {
    const [open, close] = [minutesOf(openTime), minutesOf(closeTime)];
    if (close > open) spans[dayOfWeek - 1]?.push([open, close]);
    else {
      spans[dayOfWeek - 1]?.push([open, DAY]);
      if (close > 0) spans[dayOfWeek % 7]?.push([0, close]);
    }
  }
  return weekDays.map((day, i) => {
    const merged: [number, number][] = [];
    for (const [from, to] of [...spans[i]!].sort((a, b) => a[0] - b[0])) {
      const last = merged.at(-1);
      if (last && from <= last[1]) last[1] = Math.max(last[1], to);
      else merged.push([from, to]);
    }
    return {
      day,
      isOpen: merged.length > 0,
      shifts: merged.map(([from, to]) => ({ open: timeAt(from), close: timeAt(to) })),
    };
  });
}

/** Midnight is `00:00` on the server, not `24:00`. */
export const hoursFromWeek = (days: readonly OpeningDay[]): OpeningHours[] =>
  days.flatMap(({ day, isOpen, shifts }) => {
    const at = weekDays.findIndex((name) => name === day);
    if (at < 0 || !isOpen) return [];
    return shifts.map(({ open, close }) => ({
      dayOfWeek: at + 1,
      openTime: open,
      closeTime: close === "24:00" ? "00:00" : close,
    }));
  });
