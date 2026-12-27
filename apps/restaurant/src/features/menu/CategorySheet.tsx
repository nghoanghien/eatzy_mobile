import React, { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { MotiView, Pressable, Plus, RotateCcw, Trash2, useSwipeConfirmation } from "@repo/ui";
import { sileo } from "@repo/app-ui";
import { Button, Ringed, Sheet, Sortable, moved, type SheetState } from "@repo/app-ui/kit";
import { restaurantApi } from "@/services/restaurant-api";
import type { CategoryDto, DishDto } from "@/services/restaurant-api/menu";
import { Notice } from "@/shared/Notice";
import { tellFailure } from "@/shared/tell";
import { saveCategoryBatch } from "./categoryBatch";
import type { useRestaurantMenu } from "./useRestaurantMenu";

interface Row {
  key: string;
  id?: number;
  name: string;
  isDeleted?: boolean;
}

interface CategorySheetProps {
  sheet: SheetState;
  categories: CategoryDto[];
  dishes: DishDto[];
  menu: ReturnType<typeof useRestaurantMenu>;
}

let nextKey = 0;

/** The parts of the menu, in the order customers see them. */
export function CategorySheet({ sheet, categories, dishes, menu }: CategorySheetProps) {
  const { confirm } = useSwipeConfirmation();
  const [rows, setRows] = useState<Row[]>(() => categories.map(({ id, name }) => ({ key: String(id), id, name })));
  const [isChecked, setIsChecked] = useState(false);
  const change = (key: string, patch: Partial<Row>) =>
    setRows((all) => all.map((row) => (row.key === key ? { ...row, ...patch } : row)));

  const before = new Map(categories.map((category, i) => [category.id, { name: category.name, at: i }]));
  const kept = rows.filter((row) => !row.isDeleted);
  const deleted = rows.filter((row) => row.isDeleted);
  const changed = kept
    .map((row, at) => ({ ...row, at }))
    .filter(({ id, name, at }) => {
      const old = id === undefined ? undefined : before.get(id);
      return !old || old.name !== name.trim() || old.at !== at;
    });
  const isEmptyName = kept.some((row) => !row.name.trim());

  const save = async () => {
    try {
      const failed = await menu.write(async (guard) => {
        let failure: unknown;
        for (const { id } of deleted) {
          guard();
          try {
            await restaurantApi.menu.deleteCategory(id!);
          } catch (error) {
            failure ??= error;
          }
        }
        const results = await saveCategoryBatch(
          changed.map(({ key, id, name, at }) => ({ key, id, name: name.trim(), displayOrder: at + 1 })),
          {
            create: (draft) => restaurantApi.menu.createCategory(menu.owner!, draft),
            update: (id, draft) => restaurantApi.menu.updateCategory(menu.owner!, id, draft),
          },
          guard,
        );
        return failure ?? results.find((result) => result.error)?.error;
      });
      if (failed) throw failed;
      sheet.close();
      sileo.success({ title: "Categories saved", description: "Your menu is up to date." });
    } catch (error) {
      tellFailure("Not every change was saved", error);
    }
  };

  const ask = () => {
    if (isEmptyName) {
      setIsChecked(true);
      return;
    }
    confirm({
      title: "Save the categories?",
      description:
        deleted.length > 0 ? "Only categories without dishes can be deleted." : "Customers will see the new order.",
      confirmText: "Slide to save",
      type: deleted.length > 0 ? "danger" : "success",
      onConfirm: save,
    });
  };

  return (
    <Sheet
      sheet={sheet}
      title="Categories"
      isForm
      footer={
        <Button
          label="Save changes"
          isLoading={menu.pending}
          disabled={changed.length === 0 && deleted.length === 0}
          onPress={ask}
        />
      }
    >
      <Sortable
        gap={2}
        items={rows}
        keyOf={(row) => row.key}
        onMove={(from, to) => setRows((all) => moved(all, from, to))}
      >
        {(row, _, handle) => {
          const old = row.id === undefined ? undefined : before.get(row.id);
          const state = row.isDeleted
            ? { text: "Deleted", tone: "text-red-500", frame: "border-red-200 bg-red-50" }
            : !old
              ? { text: "New", tone: "text-primary", frame: "border-lime-300 bg-lime-50" }
              : old.name !== row.name.trim()
                ? { text: "Edited", tone: "text-blue-500", frame: "border-blue-200 bg-blue-50" }
                : { text: "", tone: "", frame: "border-gray-100 bg-white" };
          const amount = dishes.filter((dish) => dish.category?.id === row.id).length;
          return (
            <View>
              <Ringed
                radius={28}
                className={`h-16 flex-row items-center gap-2 border-2 pl-3 pr-2 ${state.frame}`}
                style={styles.row}
              >
                {(focus) => (
                  <>
                    {handle}
                    <TextInput
                      {...focus}
                      value={row.name}
                      onChangeText={(name) => change(row.key, { name })}
                      editable={!row.isDeleted && !menu.pending}
                      autoFocus={row.id === undefined && !row.name}
                      placeholder="Name of the category"
                      placeholderTextColor="#9CA3AF"
                      maxLength={60}
                      accessibilityLabel="Name of the category"
                      className={`h-full flex-1 text-base font-bold ${row.isDeleted ? "text-gray-400 line-through" : "text-[#1A1A1A]"}`}
                    />
                    {state.text ? (
                      <Text className={`text-[10px] font-bold uppercase ${state.tone}`}>{state.text}</Text>
                    ) : null}
                    <Pressable
                      onPress={() => {
                        if (row.id === undefined) setRows((all) => all.filter(({ key }) => key !== row.key));
                        else if (amount > 0 && !row.isDeleted)
                          sileo.warning({
                            title: "This category has dishes",
                            description: "Move or delete them first.",
                          });
                        else change(row.key, { isDeleted: !row.isDeleted });
                      }}
                      hitSlop={4}
                      accessibilityRole="button"
                      accessibilityLabel={`${row.isDeleted ? "Restore" : "Delete"} ${row.name}`}
                      className={`h-11 w-11 items-center justify-center rounded-2xl active:scale-90 ${row.isDeleted ? "bg-white" : "bg-gray-100"}`}
                    >
                      {row.isDeleted ? <RotateCcw size={17} color="#374151" /> : <Trash2 size={17} color="#EF4444" />}
                    </Pressable>
                  </>
                )}
              </Ringed>
              {isChecked && !row.isDeleted && !row.name.trim() ? <Notice>Enter a name.</Notice> : null}
            </View>
          );
        }}
      </Sortable>
      <MotiView from={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <Pressable
          onPress={() => setRows((all) => [...all, { key: `new-${++nextKey}`, name: "" }])}
          accessibilityRole="button"
          className="-mt-1.5 h-16 flex-row items-center justify-center gap-2 rounded-[28px] border-2 border-dashed border-gray-300 active:scale-[0.98] active:bg-gray-50"
        >
          <Plus size={18} color="#6B7280" strokeWidth={2.6} />
          <Text className="text-sm font-bold text-gray-500">Add category</Text>
        </Pressable>
      </MotiView>
    </Sheet>
  );
}

const styles = StyleSheet.create({ row: { boxShadow: "0 2px 8px rgba(0,0,0,0.03)" } });
