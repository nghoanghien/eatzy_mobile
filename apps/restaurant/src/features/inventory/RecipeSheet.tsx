import React, { useState, type ReactNode } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { sileo } from "@repo/app-ui";
import {
  AmountField,
  Button,
  ChoiceField,
  PickerButton,
  PickerList,
  Ringed,
  Sheet,
  thousands,
  type SheetState,
} from "@repo/app-ui/kit";
import { AnimatePresence, DottedText, MotiView, Package, Plus, Pressable, Trash2 } from "@repo/ui";
import { restaurantApi } from "@/services/restaurant-api";
import type { RecipeLineWrite } from "@/services/restaurant-api/ops";
import { tellFailure, tellIncomplete } from "@/shared/tell";
import { costOf, portionsOf } from "./kitchen";
import type { Meal, StoreOps } from "./useStoreOps";

const KEEPS = [
  { value: "HIGH", label: "Only today" },
  { value: "MEDIUM", label: "A day or two" },
  { value: "LOW", label: "Longer" },
];

interface Line {
  key: number;
  ingredientId: number | null;
  qty: string;
  waste: string;
}
let nextKey = 0;
const number = (text: string) => Number(text.replace(",", ".")) || 0;
const decimal = (text: string) => text.replace(",", ".").replace(/[^\d.]/g, "");

const linesOf = (meal: Meal): Line[] =>
  meal.lines.map((line) => ({
    key: ++nextKey,
    ingredientId: line.ingredientId,
    qty: String(line.qtyPerPortion),
    waste: String(Math.round(line.wastePct * 100)),
  }));
const written = (lines: Line[]): RecipeLineWrite[] =>
  lines.flatMap(({ ingredientId, qty, waste }) =>
    ingredientId === null ? [] : [{ ingredientId, qtyPerPortion: number(qty), wastePct: number(waste) / 100 }],
  );

interface RecipeFormProps {
  meal: Meal;
  ops: StoreOps;
  onSaved: () => void;
  /** The fields scroll, the button stays below them. */
  children: (fields: ReactNode, button: ReactNode) => ReactNode;
}

/** What goes into one portion, what that costs, and how long the dish keeps. */
export function RecipeForm({ meal, ops, onSaved, children }: RecipeFormProps) {
  const { dish } = meal;
  const [first] = useState(() => ({
    lines: linesOf(meal),
    cost: Math.round(dish.costPrice ?? 0),
    keeps: dish.perishability ?? "",
  }));
  const [lines, setLines] = useState(first.lines);
  const [cost, setCost] = useState(first.cost);
  const [keeps, setKeeps] = useState(first.keeps);
  const [isChecked, setIsChecked] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const recipe = written(lines);
  const counted = recipe.filter(({ qtyPerPortion }) => qtyPerPortion > 0);
  const recipeCost = Math.round(costOf(counted, ops.ingredientsById));
  const portions = portionsOf(counted, ops.stockById);
  const isRecipeChanged =
    JSON.stringify(recipe) !== JSON.stringify(written(first.lines)) || recipe.length < lines.length;
  const isDishChanged = cost !== first.cost || keeps !== first.keeps;
  const used = new Set(lines.map(({ ingredientId }) => ingredientId));

  const change = (key: number, patch: Partial<Line>) =>
    setLines((all) => all.map((line) => (line.key === key ? { ...line, ...patch } : line)));

  const save = async () => {
    if (lines.some(({ ingredientId, qty }) => ingredientId === null || number(qty) <= 0)) {
      setIsChecked(true);
      tellIncomplete("Every line needs an ingredient and an amount.");
      return;
    }
    setIsSaving(true);
    try {
      await ops.write(async () => {
        if (isRecipeChanged) await restaurantApi.ops.saveRecipe(dish.dishId, recipe);
        if (isDishChanged)
          await restaurantApi.ops.saveDish(dish.dishId, {
            ...(cost !== first.cost ? { costPrice: cost } : {}),
            ...(keeps ? { perishability: keeps } : {}),
          });
      }, ["recipes", "dishes"]);
      onSaved();
      sileo.success({ title: "Recipe saved", description: dish.name });
    } catch (error) {
      tellFailure("Could not save the recipe", error);
    } finally {
      setIsSaving(false);
    }
  };

  const left = dish.price > 0 ? Math.round((1 - cost / dish.price) * 100) : null;
  return children(
    <>
      <View className="flex-row rounded-[32px] bg-[#1A1A1A] px-6 py-5">
        <View className="flex-1">
          <Text className="text-xs font-semibold text-gray-400">Ingredients of one portion</Text>
          <Text className="mt-0.5 text-xl font-bold tracking-tight text-lime-400">{thousands(recipeCost)}đ</Text>
        </View>
        <View className="items-end">
          <Text className="text-xs font-semibold text-gray-400">Stock is enough for</Text>
          <Text className="mt-0.5 text-xl font-bold tracking-tight text-white">{portions ?? "--"}</Text>
        </View>
      </View>
      <View className="gap-2.5">
        <Text className="px-2 pt-1 text-base font-bold tracking-tight text-[#1A1A1A]">For one portion</Text>
        <AnimatePresence>
          {lines.map((line) => (
            <MotiView
              key={line.key}
              from={{ opacity: 0, translateY: -8 }}
              animate={{ opacity: 1, translateY: 0 }}
              exit={{ opacity: 0, translateX: 40 }}
              transition={{ type: "timing", duration: 200 }}
            >
              <LineRow
                line={line}
                ops={ops}
                used={used}
                isChecked={isChecked}
                onChange={(patch) => change(line.key, patch)}
                onRemove={() => setLines((all) => all.filter(({ key }) => key !== line.key))}
              />
            </MotiView>
          ))}
        </AnimatePresence>
        {ops.items.length === 0 ? (
          <Text className="px-2 py-3 text-[13px] font-medium leading-5 text-gray-500">
            Add ingredients in the stock first, then choose them here.
          </Text>
        ) : (
          <Pressable
            onPress={() => setLines((all) => [...all, { key: ++nextKey, ingredientId: null, qty: "", waste: "0" }])}
            accessibilityRole="button"
            className="h-12 flex-row items-center justify-center gap-1.5 rounded-[24px] border border-dashed border-gray-300 active:bg-gray-100"
          >
            <Plus size={16} color="#6B7280" strokeWidth={2.6} />
            <Text className="text-[13px] font-bold text-gray-600">Add ingredient</Text>
          </Pressable>
        )}
      </View>
      <View className="gap-3.5 px-1 pt-2">
        <AmountField
          label="Cost of one portion"
          value={cost}
          onChange={setCost}
          hint={
            left === null || cost === 0
              ? "The advisor needs it to know what a dish earns."
              : `${left}% of the price of ${thousands(dish.price)}đ is left.`
          }
        />
        {recipeCost > 0 && recipeCost !== cost ? (
          <Pressable
            onPress={() => setCost(recipeCost)}
            hitSlop={8}
            accessibilityRole="button"
            className="-mt-1.5 self-start pl-1 active:opacity-60"
          >
            <DottedText className="text-[13px] font-bold text-lime-700" dotsClassName="border-lime-600">
              Use the {thousands(recipeCost)}đ of the recipe
            </DottedText>
          </Pressable>
        ) : null}
        <ChoiceField label="How long it keeps once made" options={KEEPS} value={keeps} onChange={setKeeps} />
      </View>
    </>,
    <Button
      label="Save recipe"
      isLoading={isSaving}
      disabled={!isRecipeChanged && !isDishChanged}
      onPress={() => void save()}
    />,
  );
}

export const RecipeSheet = ({ sheet, meal, ops }: { sheet: SheetState; meal: Meal; ops: StoreOps }) => (
  <RecipeForm meal={meal} ops={ops} onSaved={sheet.close}>
    {(fields, button) => (
      <Sheet sheet={sheet} title={meal.dish.name} isForm footer={button}>
        {fields}
      </Sheet>
    )}
  </RecipeForm>
);

interface LineRowProps {
  line: Line;
  ops: StoreOps;
  used: ReadonlySet<number | null>;
  isChecked: boolean;
  onChange: (patch: Partial<Line>) => void;
  onRemove: () => void;
}

function LineRow({ line, ops, used, isChecked, onChange, onRemove }: LineRowProps) {
  const ingredient = line.ingredientId === null ? undefined : ops.ingredientsById.get(line.ingredientId);
  const isWrong = isChecked && (!ingredient || number(line.qty) <= 0);
  // Each ingredient once: the server would refuse the second
  const options = ops.items
    .filter(({ id }) => id === line.ingredientId || !used.has(id))
    .map(({ ingredient: { id, name } }) => ({ value: String(id), label: name }));
  return (
    <View className={`gap-2.5 rounded-[28px] border bg-white p-3 ${isWrong ? "border-red-300" : "border-gray-100"}`}>
      <View className="flex-row items-center gap-2">
        <View className="flex-1">
          <PickerButton isField icon={Package} label="Ingredient" value={ingredient?.name ?? "Choose"}>
            {(close) => (
              <ScrollView style={styles.options} nestedScrollEnabled>
                <PickerList
                  options={options}
                  value={String(line.ingredientId ?? "")}
                  onChoose={(id) => {
                    onChange({ ingredientId: Number(id) });
                    close();
                  }}
                />
              </ScrollView>
            )}
          </PickerButton>
        </View>
        <Pressable
          onPress={onRemove}
          accessibilityRole="button"
          accessibilityLabel={`Remove ${ingredient?.name ?? "the line"}`}
          className="h-12 w-12 items-center justify-center rounded-2xl bg-red-50 active:scale-90"
        >
          <Trash2 size={17} color="#EF4444" />
        </Pressable>
      </View>
      <View className="flex-row gap-2">
        <SmallNumber
          label="Amount"
          value={line.qty}
          unit={ingredient?.unit === "cái" ? "pcs" : (ingredient?.unit ?? "")}
          onChange={(qty) => onChange({ qty })}
        />
        <SmallNumber
          label="Lost on the way"
          value={line.waste}
          unit="%"
          onChange={(waste) => onChange({ waste: number(waste) > 90 ? "90" : waste })}
        />
      </View>
    </View>
  );
}

interface SmallNumberProps {
  label: string;
  value: string;
  unit: string;
  onChange: (value: string) => void;
}

const SmallNumber = ({ label, value, unit, onChange }: SmallNumberProps) => (
  <Ringed radius={20} className="h-12 flex-1 flex-row items-center border border-gray-200 bg-white px-3.5">
    {(focus) => (
      <>
        <Text className="text-xs font-semibold text-gray-500">{label}</Text>
        <TextInput
          {...focus}
          value={value}
          onChangeText={(text) => onChange(decimal(text))}
          keyboardType="decimal-pad"
          selectTextOnFocus
          placeholder="0"
          placeholderTextColor="#9CA3AF"
          accessibilityLabel={label}
          className="h-full flex-1 text-right text-[15px] font-bold text-[#1A1A1A]"
          style={styles.input}
        />
        {unit ? <Text className="pl-1 text-[13px] font-bold text-gray-400">{unit}</Text> : null}
      </>
    )}
  </Ringed>
);

const styles = StyleSheet.create({ options: { maxHeight: 280 }, input: { paddingVertical: 0 } });
