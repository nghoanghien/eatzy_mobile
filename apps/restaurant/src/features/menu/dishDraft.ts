import { groupsToWrite, type DishDto, type GroupWrite } from "../../services/restaurant-api/menu";
export type OptionDraft = {
  key: string;
  id: number | null;
  name: string;
  price: string;
  available: boolean;
};
export type GroupDraft = {
  key: string;
  id: number | null;
  name: string;
  min: string;
  max: string;
  options: OptionDraft[];
};
export type DishDraft = {
  name: string;
  description: string;
  price: string;
  imageUrl: string;
  quantity: string;
  categoryId?: number;
  groups: GroupDraft[];
};
export const emptyDish = (): DishDraft => ({
  name: "",
  description: "",
  price: "",
  imageUrl: "",
  quantity: "0",
  groups: [],
});
export function draftFromDish(dish: DishDto): DishDraft {
  if ((dish.menuOptionGroupCount ?? 0) > (dish.menuOptionGroups?.length ?? 0))
    throw Error("Not all of the options have loaded. Refresh the menu and try again.");
  return {
    name: dish.name,
    description: dish.description,
    price: String(dish.price),
    imageUrl: dish.imageUrl,
    quantity: String(dish.availabilityQuantity),
    categoryId: dish.category?.id,
    groups: groupsToWrite(dish.menuOptionGroups ?? []).map((group) => ({
      key: String(group.id),
      id: group.id,
      name: group.groupName,
      min: group.minChoices === undefined ? "" : String(group.minChoices),
      max: group.maxChoices === undefined ? "" : String(group.maxChoices),
      options: group.menuOptions.map((option) => ({
        key: String(option.id),
        id: option.id,
        name: option.name,
        price: String(option.priceAdjustment),
        available: option.isAvailable ?? true,
      })),
    })),
  };
}
function number(value: string, label: string, integer = false) {
  if (!/^\d+(?:\.\d+)?$/.test(value.trim())) throw Error(`${label}: enter a number from 0.`);
  const result = Number(value);
  if (!Number.isFinite(result) || (integer && !Number.isSafeInteger(result)))
    throw Error(`${label}: this number is not valid.`);
  return result;
}
export function fieldsFromDraft(draft: DishDraft) {
  const menuOptionGroups: GroupWrite[] = draft.groups.map((group) => ({
    id: group.id,
    groupName: group.name,
    ...(group.min.trim() === "" ? {} : { minChoices: number(group.min, "Min", true) }),
    ...(group.max.trim() === "" ? {} : { maxChoices: number(group.max, "Max", true) }),
    menuOptions: group.options.map((option) => ({
      id: option.id,
      name: option.name,
      priceAdjustment: number(option.price, "Price of the option"),
      isAvailable: option.available,
    })),
  }));
  return {
    name: draft.name,
    description: draft.description,
    price: number(draft.price, "Price"),
    imageUrl: draft.imageUrl.trim(),
    availabilityQuantity: number(draft.quantity, "Stock", true),
    menuOptionGroups,
  };
}
