import React, { useState } from "react";
import { View } from "react-native";
import { sileo } from "@repo/app-ui";
import {
  AmountField,
  Button,
  ChoiceField,
  Labelled,
  PickerButton,
  PickerList,
  Sheet,
  StepperField,
  TextField,
  type SheetState,
} from "@repo/app-ui/kit";
import { Truck } from "@repo/ui";
import { restaurantApi } from "@/services/restaurant-api";
import type { Ingredient } from "@/services/restaurant-api/ops";
import { tellFailure, tellIncomplete } from "@/shared/tell";
import { UNITS } from "./units";
import type { StoreOps } from "./useStoreOps";

const NONE = "none";

interface IngredientSheetProps {
  sheet: SheetState;
  /** None for a new one. */
  ingredient?: Ingredient;
  ops: StoreOps;
}

export function IngredientSheet({ sheet, ingredient, ops }: IngredientSheetProps) {
  const known = UNITS.some(({ value }) => value === ingredient?.unit);
  // A unit of the store's own stays one to choose
  const units = ingredient && !known ? [...UNITS, { value: ingredient.unit, label: ingredient.unit }] : UNITS;
  const [name, setName] = useState(ingredient?.name ?? "");
  const [unit, setUnit] = useState<string>(ingredient?.unit ?? "g");
  const by = unit === "g" || unit === "ml" ? 1000 : 1;
  const [price, setPrice] = useState(Math.round((ingredient?.unitCost ?? 0) * by));
  const [keeps, setKeeps] = useState(ingredient?.shelfLifeDays ?? 0);
  const [spare, setSpare] = useState(ingredient?.safetyDays ?? 0);
  const [pack, setPack] = useState(ingredient?.packSize ?? 0);
  const [least, setLeast] = useState(ingredient?.minOrderQty ?? 0);
  const [supplierId, setSupplierId] = useState(ingredient?.supplierId ?? null);
  const [isChecked, setIsChecked] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const large = by === 1 ? "piece" : unit === "ml" ? "litre" : "kilo";
  const small = unit === "cái" ? "pcs" : unit;

  const save = async () => {
    if (!name.trim()) {
      setIsChecked(true);
      tellIncomplete("Enter the name of the ingredient.");
      return;
    }
    setIsSaving(true);
    try {
      await ops.write(
        () =>
          restaurantApi.ops.saveIngredient({
            id: ingredient?.id,
            name,
            unit,
            unitCost: price / by,
            shelfLifeDays: keeps || null,
            packSize: pack || null,
            minOrderQty: least || null,
            supplierId,
            safetyDays: spare,
            active: true,
          }),
        ["ingredients", "stock"],
      );
      sheet.close();
      sileo.success({ title: ingredient ? "Ingredient saved" : "Ingredient added", description: name.trim() });
    } catch (error) {
      tellFailure("Could not save the ingredient", error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Sheet
      sheet={sheet}
      title={ingredient ? "Edit ingredient" : "New ingredient"}
      isForm
      footer={<Button label={ingredient ? "Save changes" : "Add"} isLoading={isSaving} onPress={() => void save()} />}
    >
      <View className="gap-3.5 px-1">
        <TextField
          label="Name"
          isRequired
          value={name}
          onChangeText={setName}
          placeholder="Pork chop"
          maxLength={120}
          error={isChecked && !name.trim() ? "Enter a name." : undefined}
        />
        <ChoiceField
          label="Measured in"
          options={units}
          value={unit}
          onChange={setUnit}
          // The recipes and the stock are stored in it
          disabled={!!ingredient}
          hint={ingredient ? "The recipes use this unit, so it stays." : undefined}
        />
        <AmountField label={`Price of one ${large}`} value={price} onChange={setPrice} />
        <Labelled label="Supplier">
          <PickerButton
            isField
            icon={Truck}
            label="Supplier"
            value={ops.suppliers.find(({ id }) => id === supplierId)?.name ?? "None"}
          >
            {(close) => (
              <PickerList
                options={[
                  { value: NONE, label: "None" },
                  ...ops.suppliers.map(({ id, name }) => ({ value: String(id), label: name })),
                ]}
                value={supplierId === null ? NONE : String(supplierId)}
                onChoose={(id) => {
                  setSupplierId(id === NONE ? null : Number(id));
                  close();
                }}
              />
            )}
          </PickerButton>
        </Labelled>
        <View className="flex-row gap-3">
          <View className="flex-1">
            <AmountField label="One pack" value={pack} onChange={setPack} unit={small} />
          </View>
          <View className="flex-1">
            <AmountField label="Smallest order" value={least} onChange={setLeast} unit={small} />
          </View>
        </View>
        <StepperField label="Keeps for how many days" value={keeps} onChange={setKeeps} max={3650} />
        <StepperField
          label="Days to have in reserve"
          value={spare}
          onChange={setSpare}
          max={60}
          hint="The advisor orders a little earlier for it."
        />
      </View>
    </Sheet>
  );
}
