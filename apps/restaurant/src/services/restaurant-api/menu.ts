import { z } from "@repo/lib/zod";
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

const id = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const money = z.number().finite().nonnegative();
const optionSchema = z
  .object({
    id: id.nullable(),
    name: z.string().trim().min(1, "Nhập tên tùy chọn"),
    priceAdjustment: money,
    isAvailable: z.boolean().optional(),
  })
  .strict();
const groupSchema = z
  .object({
    id: id.nullable(),
    groupName: z.string().trim().min(1, "Nhập tên nhóm"),
    minChoices: count.optional(),
    maxChoices: count.optional(),
    menuOptions: z.array(optionSchema),
  })
  .strict()
  .superRefine((group, ctx) => {
    if (
      group.minChoices !== undefined &&
      group.maxChoices !== undefined &&
      group.minChoices > group.maxChoices
    )
      ctx.addIssue({
        code: "custom",
        path: ["maxChoices"],
        message: "Số chọn tối đa phải lớn hơn hoặc bằng tối thiểu",
      });
    if (
      (group.minChoices ?? 0) > group.menuOptions.length ||
      (group.maxChoices !== undefined &&
        group.maxChoices > group.menuOptions.length)
    )
      ctx.addIssue({
        code: "custom",
        path: ["menuOptions"],
        message: "Giới hạn chọn vượt số tùy chọn",
      });
  });
export const categorySchema = z
  .object({
    name: z.string().trim().min(1, "Nhập tên danh mục"),
    displayOrder: count.optional(),
  })
  .strict();
const fields = {
  name: z.string().trim().min(2, "Tên món tối thiểu 2 ký tự"),
  description: z.string(),
  price: money,
  imageUrl: z
    .string()
    .refine(
      (value) => value === "" || /^https?:\/\/\S+$/.test(value),
      "URL ảnh phải dùng http hoặc https",
    ),
  availabilityQuantity: count,
  menuOptionGroups: z.array(groupSchema).optional(),
};
export const dishCreateSchema = z
  .object({
    ...fields,
    restaurant: z.object({ id }).strict(),
    category: z.object({ id }).strict(),
  })
  .strict();
export const dishUpdateSchema = z
  .object(fields)
  .partial()
  .extend({ id, restaurantId: id, categoryId: id.optional() })
  .strict();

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
export const decodeDish: Decoder<DishDto> = (value) => {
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
          typeof option.available !== "boolean"
        )
          invalidResponse();
    }
  }
  return value as DishDto;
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
        dishes: decodeArray(decodeDish)(category.dishes),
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
