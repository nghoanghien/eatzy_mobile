import type { HttpRequest } from "@repo/types/restaurant-contract/contracts";
import { RestaurantApiError } from "@repo/types/restaurant-contract/errors";
import type { DishDto } from "@repo/types/restaurant-contract/menu";
import {
  closureSchema,
  dishOpsSchema,
  ingredientSchema,
  openingHoursSchema,
  recipeSchema,
  shiftsSchema,
  stockMoveSchema,
  supplierSchema,
  type Closure,
  type DishOpsPatch,
  type Ingredient,
  type OpeningHours,
  type RecipeLine,
  type StaffShift,
  type Stock,
  type StockMove,
  type Supplier,
} from "@repo/types/restaurant-contract/ops";
import type { ParsedQuery } from "./query";
import { SAMPLE_COSTS, SAMPLE_INGREDIENTS, SAMPLE_RECIPES, SAMPLE_SUPPLIERS } from "./sample";

const BASE = "/api/v1/restaurants/my";
const DAY = 86_400_000;
const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10);

interface Kitchen {
  ingredients: Ingredient[];
  stock: Stock[];
  suppliers: Supplier[];
  recipes: RecipeLine[];
  costs: Map<number, DishOpsPatch>;
  shifts: StaffShift[];
  hours: OpeningHours[];
  closures: Closure[];
}

function kitchenOf(owner: number, now: number): Kitchen {
  const at = (n: number) => owner * 1000 + n;
  const updatedAt = new Date(now - 5 * 3_600_000).toISOString();
  const week = [1, 2, 3, 4, 5, 6, 7];
  return {
    ingredients: SAMPLE_INGREDIENTS.map((row) => ({
      id: at(row.at),
      name: row.name,
      unit: row.unit,
      unitCost: row.cost,
      shelfLifeDays: row.keeps,
      packSize: row.pack,
      minOrderQty: row.least,
      supplierId: at(row.by),
      safetyDays: row.spare,
      active: true,
    })),
    stock: SAMPLE_INGREDIENTS.map((row, i) => ({
      ingredientId: at(row.at),
      onHandQty: row.has,
      lastStocktakeAt: i % 4 === 3 ? null : new Date(now - (i + 1) * DAY).toISOString(),
      updatedAt,
    })),
    suppliers: SAMPLE_SUPPLIERS.map((row) => ({
      id: at(row.at),
      name: row.name,
      phone: row.phone,
      leadTimeDays: row.days,
      orderCutoffTime: row.until,
      note: row.note,
    })),
    recipes: SAMPLE_RECIPES.map(([dish, ingredient, qtyPerPortion, wastePct]) => ({
      dishId: owner * 100 + dish,
      ingredientId: at(ingredient),
      qtyPerPortion,
      wastePct,
    })),
    costs: new Map(
      Object.entries(SAMPLE_COSTS).map(([dish, { cost, keeps }]) => [
        owner * 100 + Number(dish),
        { costPrice: cost, perishability: keeps },
      ]),
    ),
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
      { id: at(1), closureDate: isoDay(now + 4 * DAY), reason: "New Year's Day" },
      { id: at(2), closureDate: isoDay(now + 23 * DAY), reason: "" },
    ],
  };
}

/** The stock, the recipes and the shifts of each store, as the restaurant service keeps them. */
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

  handle(
    request: HttpRequest,
    path: string,
    query: ParsedQuery,
    owner: number,
    dishes: DishDto[],
  ): { data: unknown } | undefined {
    if (!path.startsWith(`${BASE}/`)) return undefined;
    const kitchen = this.of(owner);
    const [area = "", part = "", id = ""] = path.slice(BASE.length + 1).split("/");
    const what = `${request.method} ${area === "inventory" ? part : area}`;
    const given = Number(area === "inventory" ? id : part);
    const { body } = request;
    const mine = (ingredientId: number) => {
      const found = kitchen.ingredients.find((item) => item.id === ingredientId);
      if (!found) throw new RestaurantApiError("This ingredient is not in your stock", 400);
      return found;
    };
    const dish = () => {
      const found = dishes.find((item) => item.id === given);
      if (!found) throw new RestaurantApiError("This dish is not on your menu", 400);
      return found;
    };
    const costsOf = ({ id: dishId, name, price }: DishDto) => ({
      dishId,
      name,
      price,
      costPrice: null,
      perishability: null,
      prepTimeMinutes: null,
      maxDailyQty: null,
      ...kitchen.costs.get(dishId),
    });

    switch (what) {
      case "GET ingredients":
        return { data: kitchen.ingredients };
      case "POST ingredients": {
        const { id: known, ...fields } = ingredientSchema.parse(body);
        if (known !== undefined) mine(known);
        const saved = { ...fields, id: known ?? ++this.nextId };
        kitchen.ingredients = known
          ? kitchen.ingredients.map((item) => (item.id === known ? saved : item))
          : [...kitchen.ingredients, saved];
        if (!known)
          kitchen.stock.push({ ingredientId: saved.id, onHandQty: 0, lastStocktakeAt: null, updatedAt: null });
        return { data: saved };
      }
      case "GET stock":
        return { data: kitchen.stock };
      case "POST receipts":
      case "POST stocktakes":
      case "POST waste": {
        const move = stockMoveSchema(part as StockMove).parse(body);
        mine(move.ingredientId);
        const at = new Date(this.now()).toISOString();
        const row = kitchen.stock.find((item) => item.ingredientId === move.ingredientId)!;
        if (part === "stocktakes") Object.assign(row, { onHandQty: move.qty, lastStocktakeAt: at });
        else row.onHandQty += part === "receipts" ? move.qty : -move.qty;
        row.updatedAt = at;
        return { data: { id: ++this.nextId, ...move } };
      }
      case "GET variance": {
        if (![query.from, query.to].every((time) => Number.isFinite(Date.parse(String(time)))))
          throw new RestaurantApiError("The dates are missing.", 400);
        const rows: [at: number, counted: number, expected: number, used: number][] = [
          [1, 1800, 2650, 9400],
          [6, 620, 810, 1500],
          [2, 7400, 7520, 8100],
          [9, 96, 95, 140],
        ];
        return {
          data: rows.map(([n, actual, theoretical, used]) => ({
            ingredientId: owner * 1000 + n,
            name: SAMPLE_INGREDIENTS.find(({ at }) => at === n)!.name,
            theoretical: actual,
            actual,
            diff: actual - theoretical,
            diffRate: Number(((theoretical - actual) / used).toFixed(4)),
          })),
        };
      }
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
      case "GET bom":
        return { data: kitchen.recipes.filter((line) => dishes.some((item) => item.id === line.dishId)) };
      case "PUT bom": {
        const dishId = dish().id;
        const lines = recipeSchema.parse(body).map((line) => ({ ...line, dishId }));
        lines.forEach((line) => mine(line.ingredientId));
        kitchen.recipes = [...kitchen.recipes.filter((line) => line.dishId !== dishId), ...lines];
        return { data: lines };
      }
      case "GET dish-ops":
        return { data: dishes.map(costsOf) };
      case "PUT dish-ops": {
        const found = dish();
        kitchen.costs.set(found.id, { ...kitchen.costs.get(found.id), ...dishOpsSchema.parse(body) });
        return { data: costsOf(found) };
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
          throw new RestaurantApiError("This day off does not exist", 400);
        kitchen.closures = kitchen.closures.filter((item) => item.id !== given);
        return { data: null };
      default:
        return undefined;
    }
  }
}
