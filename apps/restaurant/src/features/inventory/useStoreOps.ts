import { useMemo } from "react";
import { restaurantApi } from "@/services/restaurant-api";
import type { Closure, Ingredient, Stock, StaffShift, Supplier } from "@/services/restaurant-api/ops";
import { useStoreAccess } from "../auth/hooks/useStoreAccess";
import { useAreaQuery, useAreaWrite, useStoreArea } from "../sync/useStoreArea";
import { costOf, portionsLeft, portionsOf, stateOf } from "./kitchen";

const { ops, menu } = restaurantApi;
const FRESH_MS = 60_000;
const byId = <T extends { id: number }>(rows: readonly T[] = []) => new Map(rows.map((row) => [row.id, row]));

const NO_INGREDIENTS: Ingredient[] = [];
const NO_STOCK: Stock[] = [];
const NO_SUPPLIERS: Supplier[] = [];
const NO_SHIFTS: StaffShift[] = [];
const NO_CLOSURES: Closure[] = [];
const MONTH_MS = 30 * 86_400_000;

/** The kitchen as the pages of the stock show it. `isSeen`: nothing is asked for before somebody looks. */
export function useStoreOps(isSeen: boolean) {
  const area = useStoreArea("ops");
  const write = useAreaWrite(area);
  const mayPlan = useStoreAccess().may("MANAGE_SHIFTS");
  const options = { isWanted: isSeen, staleTime: FRESH_MS };
  /** The hours of the staff and of the store. */
  const planning = { ...options, isWanted: isSeen && mayPlan };
  const ingredients = useAreaQuery(area, "ingredients", (signal) => ops.ingredients(signal), options);
  const stock = useAreaQuery(area, "stock", (signal) => ops.stock(signal), options);
  const recipes = useAreaQuery(area, "recipes", (signal) => ops.recipes(signal), options);
  const suppliers = useAreaQuery(area, "suppliers", (signal) => ops.suppliers(signal), options);
  const dishes = useAreaQuery(area, "dishes", (signal) => ops.dishes(signal), options);
  const photos = useAreaQuery(
    area,
    "photos",
    async (signal) =>
      new Map(
        (await menu.mine(signal)).dishes.flatMap((part) => part.dishes.map(({ id, imageUrl }) => [id, imageUrl])),
      ),
    options,
  );
  const shifts = useAreaQuery(area, "shifts", (signal) => ops.shifts(signal), planning);
  const hours = useAreaQuery(area, "hours", (signal) => ops.openingHours(signal), planning);
  const closures = useAreaQuery(area, "closures", (signal) => ops.closures(signal), planning);
  const losses = useAreaQuery(
    area,
    "losses",
    (signal) => ops.variance(new Date(Date.now() - MONTH_MS).toISOString(), new Date().toISOString(), signal),
    options,
  );

  const ingredientsById = useMemo(() => byId(ingredients.data), [ingredients.data]);
  const suppliersById = useMemo(() => byId(suppliers.data), [suppliers.data]);
  const stockById = useMemo(() => new Map(stock.data?.map((row) => [row.ingredientId, row])), [stock.data]);

  const items = useMemo(
    () =>
      (ingredients.data ?? NO_INGREDIENTS)
        .filter(({ active }) => active)
        .map((ingredient) => {
          const row = stockById.get(ingredient.id);
          const onHand = row?.onHandQty ?? 0;
          const portions = portionsLeft(ingredient.id, onHand, recipes.data ?? []);
          return {
            id: ingredient.id,
            ingredient,
            onHand,
            countedAt: row?.lastStocktakeAt ?? null,
            portions,
            state: stateOf(ingredient, onHand, portions),
            supplier: ingredient.supplierId === null ? undefined : suppliersById.get(ingredient.supplierId),
          };
        }),
    [ingredients.data, recipes.data, stockById, suppliersById],
  );

  const meals = useMemo(
    () =>
      (dishes.data ?? []).map((dish) => {
        const lines = (recipes.data ?? []).filter((line) => line.dishId === dish.dishId);
        return {
          id: dish.dishId,
          dish,
          lines,
          photo: photos.data?.get(dish.dishId),
          recipeCost: costOf(lines, ingredientsById),
          portions: portionsOf(lines, stockById),
        };
      }),
    [dishes.data, ingredientsById, photos.data, recipes.data, stockById],
  );

  const all = [ingredients, stock, recipes, suppliers, dishes, ...(mayPlan ? [shifts, hours, closures] : [])];
  return {
    write,
    mayPlan,
    items,
    meals,
    ingredientsById,
    stockById,
    suppliers: suppliers.data ?? NO_SUPPLIERS,
    shifts: shifts.data ?? NO_SHIFTS,
    hours: hours.data,
    closures: closures.data ?? NO_CLOSURES,
    losses: losses.data ?? [],
    isLoading: all.some((query) => query.isPending),
    isError: all.some((query) => query.isError && !query.data),
    refresh: () => Promise.all([...all, losses, photos].map((query) => query.refetch())),
  };
}

export type StoreOps = ReturnType<typeof useStoreOps>;
export type StockItem = StoreOps["items"][number];
export type Meal = StoreOps["meals"][number];
