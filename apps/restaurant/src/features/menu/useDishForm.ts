import { useState } from "react";
import { sileo } from "@repo/app-ui";
import type { SheetState } from "@repo/app-ui/kit";
import { useSwipeConfirmation } from "@repo/ui";
import { restaurantApi } from "@/services/restaurant-api";
import { dishCreateSchema, dishUpdateSchema, type CategoryDto, type DishDto } from "@/services/restaurant-api/menu";
import { tellFailure, tellIncomplete } from "@/shared/tell";
import { uploadPicture } from "@/shared/upload";
import { draftFromDish, emptyDish, fieldsFromDraft, type DishDraft } from "./dishDraft";
import { faultOf } from "./optionDraft";
import type { useRestaurantMenu } from "./useRestaurantMenu";

export interface DishFormProps {
  sheet: SheetState;
  /** None for a new one. */
  dish?: DishDto;
  categories: CategoryDto[];
  menu: ReturnType<typeof useRestaurantMenu>;
}

/** The dish as it is being typed. `onWrong`: which part has something to correct. */
export function useDishForm(
  { sheet, dish, categories, menu }: DishFormProps,
  onWrong?: (part: "info" | "options") => void,
) {
  const { confirm } = useSwipeConfirmation();
  const [first] = useState<DishDraft>(() =>
    dish ? draftFromDish(dish) : { ...emptyDish(), price: "0", categoryId: categories[0]?.id },
  );
  const [draft, setDraft] = useState(first);
  const [isChecked, setIsChecked] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const set = (patch: Partial<DishDraft>) => setDraft((now) => ({ ...now, ...patch }));

  const stock = Number(draft.quantity) || 0;
  const missing = {
    name: draft.name.trim().length < 2 ? "At least 2 letters." : undefined,
    categoryId: draft.categoryId === undefined ? "Choose a category." : undefined,
    price: Number(draft.price) > 0 ? undefined : "Enter the price.",
  };
  const faults: Partial<typeof missing> = isChecked ? missing : {};
  const isInfoWrong = Object.values(missing).some(Boolean);
  const wrongGroup = faultOf(draft.groups);
  const isChanged = JSON.stringify(draft) !== JSON.stringify(first);

  const save = async () => {
    setIsSending(true);
    try {
      await menu.write(async (guard) => {
        const imageUrl = await uploadPicture(draft.imageUrl, "dishes");
        guard();
        const fields = fieldsFromDraft({ ...draft, imageUrl });
        if (dish)
          await restaurantApi.menu.updateDish(
            dishUpdateSchema.parse({ ...fields, id: dish.id, restaurantId: menu.owner, categoryId: draft.categoryId }),
          );
        else
          await restaurantApi.menu.createDish(
            dishCreateSchema.parse({ ...fields, restaurant: { id: menu.owner }, category: { id: draft.categoryId } }),
          );
      });
      sheet.close();
      sileo.success({ title: dish ? "Dish saved" : "Dish added", description: draft.name.trim() });
    } catch (error) {
      tellFailure("Could not save the dish", error);
    } finally {
      setIsSending(false);
    }
  };

  const ask = () => {
    if (isInfoWrong || wrongGroup) {
      setIsChecked(true);
      onWrong?.(isInfoWrong ? "info" : "options");
      if (isInfoWrong) tellIncomplete("Look for the fields in red.");
      else tellIncomplete(wrongGroup);
      return;
    }
    confirm({
      title: dish ? "Save this dish?" : "Add this dish?",
      description: `“${draft.name.trim()}” will be on your menu like this.`,
      confirmText: dish ? "Slide to save" : "Slide to add",
      type: "success",
      onConfirm: save,
    });
  };

  return {
    draft,
    set,
    stock,
    /** What each field has wrong, once somebody has tried to save. */
    faults,
    isChecked,
    isChanged,
    isSending,
    ask,
  };
}

export type DishForm = ReturnType<typeof useDishForm>;
