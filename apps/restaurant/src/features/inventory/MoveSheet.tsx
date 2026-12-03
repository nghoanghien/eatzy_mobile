import React, { useState } from "react";
import { Text, View } from "react-native";
import { sileo } from "@repo/app-ui";
import {
  AmountField,
  Button,
  DecimalField,
  RoundButton,
  Segmented,
  Sheet,
  TextField,
  type SheetState,
} from "@repo/app-ui/kit";
import { ArrowRight, Edit2, MotiView, Pressable, haptic } from "@repo/ui";
import { restaurantApi } from "@/services/restaurant-api";
import type { StockMove } from "@/services/restaurant-api/ops";
import { tellFailure } from "@/shared/tell";
import { quantity } from "./units";
import type { StockItem, StoreOps } from "./useStoreOps";

const MOVES = [
  { id: "receipts", label: "Came in" },
  { id: "stocktakes", label: "Counted" },
  { id: "waste", label: "Thrown away" },
] as const satisfies readonly { id: StockMove; label: string }[];

const WORDS: Record<StockMove, { field: string; button: string; done: string; hint: string }> = {
  receipts: { field: "How much came in", button: "Add to stock", done: "Added to stock", hint: "" },
  stocktakes: {
    field: "How much is there",
    button: "Save the count",
    done: "Count saved",
    hint: "The stock becomes what you counted.",
  },
  waste: { field: "How much was thrown away", button: "Take off stock", done: "Taken off stock", hint: "" },
};

/** Things are weighed in kilos, and stored in grams. */
const LARGE: Record<string, { name: string; by: number }> = {
  g: { name: "kg", by: 1000 },
  ml: { name: "l", by: 1000 },
};

interface MoveSheetProps {
  sheet: SheetState;
  item: StockItem;
  write: StoreOps["write"];
  onEdit: (item: StockItem) => void;
}

/** What happened to the stock of one ingredient. */
export function MoveSheet({ sheet, item, write, onEdit }: MoveSheetProps) {
  const { ingredient, onHand } = item;
  const { name: unit, by } = LARGE[ingredient.unit] ?? { name: "pcs", by: 1 };
  const [move, setMove] = useState<StockMove>("receipts");
  const [typed, setTyped] = useState(0);
  const [price, setPrice] = useState(Math.round(ingredient.unitCost * by));
  const [note, setNote] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const words = WORDS[move];
  const qty = typed * by;
  const next = move === "receipts" ? onHand + qty : move === "waste" ? onHand - qty : qty;
  const pack = (ingredient.packSize ?? 0) / by;

  const save = async () => {
    setIsSaving(true);
    try {
      await write(
        () =>
          restaurantApi.ops.moveStock(move, {
            ingredientId: ingredient.id,
            qty,
            ...(move === "receipts" ? { unitCost: price / by } : {}),
            ...(note.trim() ? { note } : {}),
          }),
        ["stock", "losses"],
      );
      sheet.close();
      sileo.success({ title: words.done, description: `${ingredient.name}: ${quantity(next, ingredient.unit)}` });
    } catch (error) {
      tellFailure("Could not change the stock", error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Sheet
      sheet={sheet}
      title={ingredient.name}
      height="86%"
      isForm
      aside={
        <RoundButton
          icon={Edit2}
          label="Edit the ingredient"
          onPress={() => {
            sheet.close();
            onEdit(item);
          }}
        />
      }
      footer={
        <Button
          label={words.button}
          isLoading={isSaving}
          disabled={typed <= 0 && move !== "stocktakes"}
          onPress={() => void save()}
        />
      }
    >
      <Segmented
        segments={MOVES}
        value={move}
        onChange={(next) => {
          setMove(next);
          setTyped(0);
        }}
      />
      <View className="flex-row items-center justify-between rounded-[32px] bg-[#1A1A1A] px-6 py-5">
        <Amount label="Now" value={quantity(onHand, ingredient.unit)} />
        <ArrowRight size={20} color="#A3E635" strokeWidth={2.6} />
        <Amount label="After" value={quantity(next, ingredient.unit)} isNew isWrong={next < 0} />
      </View>
      <MotiView
        key={move}
        from={{ opacity: 0, translateY: 12 }}
        animate={{ opacity: 1, translateY: 0 }}
        transition={{ type: "timing", duration: 220 }}
        className="gap-3.5 px-1 pt-1"
      >
        <DecimalField
          label={words.field}
          isRequired
          value={typed}
          onChange={setTyped}
          unit={unit}
          hint={words.hint || undefined}
          error={next < 0 ? "That is more than there is." : undefined}
        />
        {move === "receipts" ? (
          <>
            {pack > 0 ? (
              <View className="-mt-1 flex-row gap-2">
                {[1, 5, 10].map((packs) => (
                  <Pressable
                    key={packs}
                    onPress={() => {
                      haptic.light();
                      setTyped(Number((typed + packs * pack).toFixed(3)));
                    }}
                    accessibilityRole="button"
                    className="h-11 flex-1 items-center justify-center rounded-2xl bg-lime-100 active:scale-95"
                  >
                    <Text className="text-[13px] font-bold text-lime-700">
                      +{packs} {packs === 1 ? "pack" : "packs"}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
            <AmountField label={`Price of one ${by === 1 ? "piece" : unit}`} value={price} onChange={setPrice} />
          </>
        ) : null}
        {move === "waste" ? (
          <TextField
            label="Reason"
            value={note}
            onChangeText={setNote}
            placeholder="Spoiled, spilled, burnt"
            maxLength={200}
          />
        ) : null}
      </MotiView>
    </Sheet>
  );
}

interface AmountProps {
  label: string;
  value: string;
  isNew?: boolean;
  isWrong?: boolean;
}

const Amount = ({ label, value, isNew, isWrong }: AmountProps) => (
  <View className={isNew ? "items-end" : ""}>
    <Text className="text-xs font-semibold text-gray-400">{label}</Text>
    <Text
      className={`mt-0.5 text-xl font-bold tracking-tight ${isWrong ? "text-red-400" : isNew ? "text-lime-400" : "text-white"}`}
    >
      {value}
    </Text>
  </View>
);
