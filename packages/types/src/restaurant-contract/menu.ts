import {
  schema,
  strict,
  record,
  text,
  numeric,
  integer as countValue,
  list,
  bool,
  fail,
  isPicture,
} from "./schema";
import { invalidResponse, isRecord } from "./errors";
import { positiveId } from "./decoders";
import type { Decoder } from "./contracts";

export type MenuOptionDto = {
  id: number;
  name: string;
  priceAdjustment: number;
  available: boolean;
};
export type MenuGroupDto = {
  id: number;
  name: string;
  minChoices?: number;
  maxChoices?: number;
  menuOptions: MenuOptionDto[];
};
export type CategoryDto = {
  id: number;
  name: string;
  slug?: string;
  restaurant?: { id: number };
  displayOrder?: number;
};
export type DishDto = {
  id: number;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  availabilityQuantity: number;
  restaurant?: { id: number };
  category?: { id: number; name: string };
  menuOptionGroupCount?: number;
  menuOptionGroups?: MenuGroupDto[];
};
export type MenuTreeDto = {
  id: number;
  name: string;
  dishes: { id: number; name: string; dishes: DishDto[] }[];
};
export type CategoryWrite = { name: string; displayOrder?: number };
export type GroupWrite = {
  id: number | null;
  groupName: string;
  minChoices?: number;
  maxChoices?: number;
  menuOptions: {
    id: number | null;
    name: string;
    priceAdjustment: number;
    isAvailable?: boolean;
  }[];
};
export type DishFields = {
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  availabilityQuantity: number;
  menuOptionGroups?: GroupWrite[];
};
export type DishCreate = DishFields & {
  restaurant: { id: number };
  category: { id: number };
};
export type DishUpdate = Partial<DishFields> & {
  id: number;
  restaurantId: number;
  categoryId?: number;
};

const idValue = (value: unknown) => countValue(value, 1);
const moneyValue = (value: unknown) => {
  const n = numeric(value);
  if (n < 0) fail("Amount must be nonnegative.");
  return n;
};
const imageValue = (value: unknown) => {
  const s = text(value);
  if (s && !isPicture(s)) fail("The photo has no valid address.");
  return s;
};
function groupValue(input: unknown): GroupWrite {
  const g = strict(input, [
    "id",
    "groupName",
    "minChoices",
    "maxChoices",
    "menuOptions",
  ]);
  const result: GroupWrite = {
    id: g.id === null ? null : idValue(g.id),
    groupName: text(g.groupName).trim(),
    menuOptions: list(g.menuOptions).map((input) => {
      const o = strict(input, ["id", "name", "priceAdjustment", "isAvailable"]);
      const option: GroupWrite["menuOptions"][number] = {
        id: o.id === null ? null : idValue(o.id),
        name: text(o.name).trim(),
        priceAdjustment: moneyValue(o.priceAdjustment),
      };
      if (!option.name) fail("Option name is required.");
      if (o.isAvailable !== undefined) option.isAvailable = bool(o.isAvailable);
      return option;
    }),
  };
  if (!result.groupName) fail("Group name is required.");
  if (g.minChoices !== undefined) result.minChoices = countValue(g.minChoices);
  if (g.maxChoices !== undefined) result.maxChoices = countValue(g.maxChoices);
  if (
    (result.minChoices ?? 0) > (result.maxChoices ?? Infinity) ||
    (result.minChoices ?? 0) > result.menuOptions.length ||
    (result.maxChoices ?? 0) > result.menuOptions.length
  )
    fail("Choice limits exceed available options.");
  return result;
}
export const categorySchema = schema<CategoryWrite>((input) => {
  const v = strict(input, ["name", "displayOrder"]),
    name = text(v.name).trim();
  if (!name) fail("Category name is required.");
  return {
    name,
    ...(v.displayOrder === undefined
      ? {}
      : { displayOrder: countValue(v.displayOrder) }),
  };
});
function fieldsValue(
  v: Record<string, unknown>,
  required: boolean,
): Partial<DishFields> {
  const result: Partial<DishFields> = {};
  if (required || v.name !== undefined) {
    result.name = text(v.name).trim();
    if (result.name.length < 2) fail("Dish name requires two characters.");
  }
  if (required || v.description !== undefined)
    result.description = text(v.description);
  if (required || v.price !== undefined) result.price = moneyValue(v.price);
  if (required || v.imageUrl !== undefined)
    result.imageUrl = imageValue(v.imageUrl);
  if (required || v.availabilityQuantity !== undefined)
    result.availabilityQuantity = countValue(v.availabilityQuantity);
  if (v.menuOptionGroups !== undefined)
    result.menuOptionGroups = list(v.menuOptionGroups).map(groupValue);
  return result;
}
const fieldKeys = [
  "name",
  "description",
  "price",
  "imageUrl",
  "availabilityQuantity",
  "menuOptionGroups",
];
export const dishCreateSchema = schema<DishCreate>((input) => {
  const v = strict(input, [...fieldKeys, "restaurant", "category"]);
  return {
    ...(fieldsValue(v, true) as DishFields),
    restaurant: { id: idValue(strict(v.restaurant, ["id"]).id) },
    category: { id: idValue(strict(v.category, ["id"]).id) },
  };
});
export const dishUpdateSchema = schema<DishUpdate>((input) => {
  const v = strict(input, [...fieldKeys, "id", "restaurantId", "categoryId"]);
  return {
    ...fieldsValue(v, false),
    id: idValue(v.id),
    restaurantId: idValue(v.restaurantId),
    ...(v.categoryId === undefined
      ? {}
      : { categoryId: idValue(v.categoryId) }),
  };
});

const finite = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;
const integer = (value: unknown): value is number =>
  finite(value) && Number.isSafeInteger(value);
export const decodeCategory: Decoder<CategoryDto> = (value) => {
  if (
    !isRecord(value) ||
    !positiveId(value.id) ||
    typeof value.name !== "string" ||
    !(value.slug === undefined || typeof value.slug === "string") ||
    !(value.displayOrder === undefined || integer(value.displayOrder)) ||
    !(
      value.restaurant === undefined ||
      (isRecord(value.restaurant) && positiveId(value.restaurant.id))
    )
  )
    invalidResponse();
  return value as CategoryDto;
};
export const decodeMenuDish: Decoder<DishDto> = (value) => {
  if (
    !isRecord(value) ||
    !positiveId(value.id) ||
    !["name", "description", "imageUrl"].every(
      (key) => typeof value[key] === "string",
    ) ||
    !finite(value.price) ||
    !integer(value.availabilityQuantity) ||
    !(
      value.menuOptionGroupCount === undefined ||
      integer(value.menuOptionGroupCount)
    ) ||
    !(
      value.restaurant === undefined ||
      (isRecord(value.restaurant) && positiveId(value.restaurant.id))
    ) ||
    !(
      value.category === undefined ||
      (isRecord(value.category) &&
        positiveId(value.category.id) &&
        typeof value.category.name === "string")
    )
  )
    invalidResponse();
  if (value.menuOptionGroups !== undefined) {
    if (!Array.isArray(value.menuOptionGroups)) invalidResponse();
    for (const group of value.menuOptionGroups) {
      if (
        !isRecord(group) ||
        !positiveId(group.id) ||
        typeof group.name !== "string" ||
        !(group.minChoices === undefined || integer(group.minChoices)) ||
        !(group.maxChoices === undefined || integer(group.maxChoices)) ||
        !Array.isArray(group.menuOptions)
      )
        invalidResponse();
      for (const option of group.menuOptions)
        if (
          !isRecord(option) ||
          !positiveId(option.id) ||
          typeof option.name !== "string" ||
          !finite(option.priceAdjustment) ||
          typeof option.isAvailable !== "boolean"
        )
          invalidResponse();
    }
  }
  const dish = value as Omit<DishDto, "menuOptionGroups">;
  return {
    ...dish,
    ...(value.menuOptionGroups === undefined
      ? {}
      : {
          menuOptionGroups: (
            value.menuOptionGroups as {
              id: number;
              name: string;
              minChoices?: number;
              maxChoices?: number;
              menuOptions: {
                id: number;
                name: string;
                priceAdjustment: number;
                isAvailable: boolean;
              }[];
            }[]
          ).map((group) => ({
            ...group,
            menuOptions: group.menuOptions.map((option) => ({
              id: option.id,
              name: option.name,
              priceAdjustment: option.priceAdjustment,
              available: option.isAvailable,
            })),
          })),
        }),
  };
};
// /dishes/{id} and /dishes/restaurant/{id} use the dish wrapper DTO.
// The restaurant-menu endpoint has a different nested option DTO.
export const decodeDish: Decoder<DishDto> = (input) => {
  const row = record(input);
  const groups =
    row.menuOptionGroups === undefined
      ? undefined
      : list(row.menuOptionGroups).map((input) => {
          const group = record(input);
          return {
            id: group.id,
            name: text(group.title),
            minChoices: countValue(group.minSelect),
            maxChoices: countValue(group.maxSelect),
            menuOptions: list(group.options).map((input) => {
              const option = record(input);
              return {
                id: option.id,
                name: text(option.name),
                priceAdjustment: numeric(option.price),
                isAvailable: true,
              };
            }),
          };
        });
  return decodeMenuDish({
    ...row,
    ...(groups === undefined ? {} : { menuOptionGroups: groups }),
  });
};
export function decodeArray<T>(decode: Decoder<T>): Decoder<T[]> {
  return (value) => {
    if (!Array.isArray(value)) invalidResponse();
    return value.map(decode);
  };
}
export const decodeMenuTree: Decoder<MenuTreeDto> = (value) => {
  if (
    !isRecord(value) ||
    !positiveId(value.id) ||
    typeof value.name !== "string" ||
    !Array.isArray(value.dishes)
  )
    invalidResponse();
  return {
    id: value.id,
    name: value.name,
    dishes: value.dishes.map((category) => {
      if (
        !isRecord(category) ||
        !positiveId(category.id) ||
        typeof category.name !== "string"
      )
        invalidResponse();
      return {
        id: category.id,
        name: category.name,
        dishes: decodeArray(decodeMenuDish)(category.dishes),
      };
    }),
  };
};

export function groupsToWrite(groups: MenuGroupDto[]): GroupWrite[] {
  return groups.map((group) => ({
    id: group.id,
    groupName: group.name,
    ...(group.minChoices !== undefined ? { minChoices: group.minChoices } : {}),
    ...(group.maxChoices !== undefined ? { maxChoices: group.maxChoices } : {}),
    menuOptions: group.menuOptions.map((option) => ({
      id: option.id,
      name: option.name,
      priceAdjustment: option.priceAdjustment,
      isAvailable: option.available,
    })),
  }));
}

export function dishWriteToWire(data: DishCreate | DishUpdate) {
  const rid = "restaurantId" in data ? data.restaurantId : data.restaurant.id;
  const cid = "restaurantId" in data ? data.categoryId : data.category.id;
  const { menuOptionGroups, ...fields } = data;
  return {
    ...fields,
    restaurant: { id: rid },
    category: cid === undefined ? undefined : { id: cid },
    restaurantId: rid,
    categoryId: cid,
    menuOptionGroups: menuOptionGroups?.map((group) => ({
      id: group.id,
      name: group.groupName,
      minChoices: group.minChoices ?? 0,
      maxChoices: group.maxChoices ?? 0,
      menuOptions: group.menuOptions.map((option) => ({
        id: option.id,
        name: option.name,
        priceAdjustment: option.priceAdjustment,
        isAvailable: option.isAvailable ?? true,
      })),
    })),
  };
}
export function dishWriteFromWire(
  input: unknown,
  create: true,
): ReturnType<typeof dishCreateSchema.safeParse>;
export function dishWriteFromWire(
  input: unknown,
  create: false,
): ReturnType<typeof dishUpdateSchema.safeParse>;
export function dishWriteFromWire(input: unknown, create: boolean) {
  const row = strict(input, [
    ...fieldKeys,
    "id",
    "restaurant",
    "category",
    "restaurantId",
    "categoryId",
  ]);
  const groups =
    row.menuOptionGroups === undefined
      ? undefined
      : list(row.menuOptionGroups).map((input) => {
          const group = strict(input, [
            "id",
            "name",
            "minChoices",
            "maxChoices",
            "menuOptions",
          ]);
          return {
            id: group.id,
            groupName: group.name,
            minChoices: group.minChoices,
            maxChoices: group.maxChoices,
            menuOptions: group.menuOptions,
          };
        });
  const fields = Object.fromEntries(
    fieldKeys
      .filter((key) => key !== "menuOptionGroups" && row[key] !== undefined)
      .map((key) => [key, row[key]]),
  );
  if (groups !== undefined) fields.menuOptionGroups = groups;
  return create
    ? dishCreateSchema.safeParse({
        ...fields,
        restaurant: row.restaurant,
        category: row.category,
      })
    : dishUpdateSchema.safeParse({
        ...fields,
        id: row.id,
        restaurantId: row.restaurantId,
        categoryId: row.categoryId,
      });
}
export function dishResponseToWire(dish: DishDto) {
  const { menuOptionGroups, ...fields } = dish;
  return {
    ...fields,
    ...(menuOptionGroups === undefined
      ? {}
      : {
          menuOptionGroups: menuOptionGroups.map((group) => ({
            id: group.id,
            title: group.name,
            required: (group.minChoices ?? 0) > 0,
            minSelect: group.minChoices ?? 0,
            maxSelect: group.maxChoices ?? 0,
            options: group.menuOptions.map((option) => ({
              id: option.id,
              name: option.name,
              price: option.priceAdjustment,
            })),
          })),
        }),
  };
}
export function menuDishToWire(dish: DishDto) {
  return {
    ...dish,
    menuOptionGroups: dish.menuOptionGroups?.map((group) => ({
      ...group,
      menuOptions: group.menuOptions.map(({ available, ...option }) => ({
        ...option,
        isAvailable: available,
      })),
    })),
  };
}
