import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { sileo } from "@repo/app-ui";
import {
  AmountField,
  Button,
  ImageField,
  Labelled,
  PickerButton,
  PickerList,
  Segmented,
  Sheet,
  TextField,
  type SheetState,
} from "@repo/app-ui/kit";
import { LayoutGrid, MotiView, Pressable, useSwipeConfirmation } from "@repo/ui";
import { restaurantApi } from "@/services/restaurant-api";
import { dishCreateSchema, dishUpdateSchema, type CategoryDto, type DishDto } from "@/services/restaurant-api/menu";
import { tellFailure, tellIncomplete } from "@/shared/tell";
import { uploadPicture } from "@/shared/upload";
import { draftFromDish, emptyDish, fieldsFromDraft, type DishDraft } from "./dishDraft";
import { OptionGroups } from "./OptionGroups";
import type { useRestaurantMenu } from "./useRestaurantMenu";

const STEPS = [-10, -1, 1, 10];

interface DishSheetProps {
  sheet: SheetState;
  /** None for a new one. */
  dish?: DishDto;
  categories: CategoryDto[];
  menu: ReturnType<typeof useRestaurantMenu>;
}

export function DishSheet({ sheet, dish, categories, menu }: DishSheetProps) {
  const { confirm } = useSwipeConfirmation();
  const [part, setPart] = useState<"info" | "options">("info");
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
  const isInfoWrong = Object.values(missing).some(Boolean);
  const wrongGroup = draft.groups
    .map(({ name, min, max, options }) => {
      if (!name.trim()) return "A group has no name.";
      const label = `“${name.trim()}”`;
      if (options.length === 0) return `${label} has no options.`;
      if (options.some((option) => !option.name.trim())) return `An option of ${label} has no name.`;
      if (Number(min || 0) > options.length || Number(max || 0) > options.length)
        return `${label} has only ${options.length} to choose from.`;
      if (max.trim() && Number(min || 0) > Number(max)) return `The min of ${label} is above its max.`;
      return "";
    })
    .find(Boolean);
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
      setPart(isInfoWrong ? "info" : "options");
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

  return (
    <Sheet
      sheet={sheet}
      title={dish ? "Edit dish" : "New dish"}
      isForm
      footer={
        <Button
          label={!dish ? "Create dish" : isChanged ? "Save changes" : "Saved"}
          disabled={!isChanged}
          isLoading={isSending}
          onPress={ask}
        />
      }
    >
      <Segmented
        segments={[
          { id: "info", label: "Info" },
          {
            id: "options",
            label: "Options",
            count: draft.groups.length,
            badge: { back: "#78C841", front: "#1A1A1A" },
          },
        ]}
        value={part}
        onChange={setPart}
      />
      <MotiView
        key={part}
        from={{ opacity: 0, translateX: part === "info" ? -16 : 16 }}
        animate={{ opacity: 1, translateX: 0 }}
        transition={{ type: "timing", duration: 220 }}
        style={styles.part}
      >
        {part === "options" ? (
          <OptionGroups groups={draft.groups} onChange={(groups) => set({ groups })} isChecked={isChecked} />
        ) : (
          <>
            <ImageField
              label="Photo"
              uri={draft.imageUrl || undefined}
              onChange={(imageUrl) => set({ imageUrl })}
              ratio={16 / 10}
            />
            <TextField
              label="Name"
              isRequired
              value={draft.name}
              onChangeText={(name) => set({ name })}
              placeholder="Broken rice with grilled pork"
              maxLength={120}
              error={isChecked ? missing.name : undefined}
            />
            <Labelled label="Category" isRequired error={isChecked ? missing.categoryId : undefined}>
              <PickerButton
                isField
                icon={LayoutGrid}
                label="Category"
                value={categories.find(({ id }) => id === draft.categoryId)?.name ?? "Choose"}
              >
                {(close) => (
                  <PickerList
                    options={categories.map(({ id, name }) => ({ value: String(id), label: name }))}
                    value={String(draft.categoryId ?? "")}
                    onChoose={(id) => {
                      set({ categoryId: Number(id) });
                      close();
                    }}
                  />
                )}
              </PickerButton>
            </Labelled>
            <AmountField
              label="Price"
              isRequired
              value={Number(draft.price) || 0}
              onChange={(price) => set({ price: String(price) })}
              error={isChecked ? missing.price : undefined}
            />
            <AmountField
              label="Stock"
              unit="left"
              value={stock}
              onChange={(quantity) => set({ quantity: String(quantity) })}
            />
            <View className="-mt-1 flex-row gap-2">
              {STEPS.map((step) => (
                <Pressable
                  key={step}
                  onPress={() => set({ quantity: String(Math.max(0, stock + step)) })}
                  accessibilityRole="button"
                  accessibilityLabel={`${step > 0 ? "Add" : "Take off"} ${Math.abs(step)}`}
                  className={`h-11 flex-1 items-center justify-center rounded-2xl active:scale-95 ${step > 0 ? "bg-lime-100" : "bg-gray-100"}`}
                >
                  <Text className={`text-sm font-bold ${step > 0 ? "text-lime-700" : "text-gray-600"}`}>
                    {step > 0 ? `+${step}` : `−${-step}`}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextField
              label="Description"
              value={draft.description}
              onChangeText={(description) => set({ description })}
              placeholder="What is in it, and what makes it good"
              multiline
              maxLength={500}
            />
          </>
        )}
      </MotiView>
    </Sheet>
  );
}

const styles = StyleSheet.create({ part: { gap: 14, paddingHorizontal: 4, paddingTop: 4 } });
