import { useQuery } from "@tanstack/react-query";
import { restaurantTypeApi } from "@repo/api";
import type { FoodType } from "@repo/types";

/** The lists of the Home page of the customers. */
export const useFoodTypes = () =>
  useQuery({
    queryKey: ["admin-food-types"],
    queryFn: async () => {
      const { data } = await restaurantTypeApi.getAllRestaurantTypes();
      return ((data?.result ?? []) as unknown as FoodType[]).map((type) => ({ ...type, id: Number(type.id) }));
    },
  });

/** `Gà Rán` → `ga-ran`. A name without a single Latin letter gets one from the time. */
export const slugOf = (name: string, now = Date.now()) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || `type-${now}`;

/** Whether another type is called the same, whatever the capitals and accents. */
export const isTaken = (types: readonly FoodType[], name: string, id?: number) =>
  types.some((type) => type.id !== id && slugOf(type.name, 0) === slugOf(name, 0));
