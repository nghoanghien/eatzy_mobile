import React, { memo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Columns, EmptyState, FadeUp } from "@repo/app-ui";
import { Pill, count, vnd } from "@repo/app-ui/kit";
import { ChefHat, ImageWithFallback, Pressable, SearchX } from "@repo/ui";
import { Row, Tile } from "@/features/reports/ReportKit";
import { LOW_PORTIONS } from "./kitchen";
import type { Meal, StoreOps } from "./useStoreOps";

/** Food that costs more than this part of its price leaves too little for the rest. */
const THIN = 0.5;

interface RecipesViewProps {
  ops: StoreOps;
  search: string;
  onOpen: (meal: Meal) => void;
}

export function RecipesView({ ops, search, onOpen }: RecipesViewProps) {
  const { meals } = ops;
  if (meals.length === 0)
    return (
      <EmptyState
        className="py-16"
        icon={ChefHat}
        title="No dishes yet"
        description="Add dishes to your menu first, then say what goes into them."
      />
    );
  const wanted = search.toLowerCase();
  const rows = meals
    .filter(({ dish }) => dish.name.toLowerCase().includes(wanted))
    // What still has to be filled in comes first
    .sort((a, b) => Number(a.lines.length > 0) - Number(b.lines.length > 0));
  const priced = meals.filter(({ dish }) => dish.costPrice !== null && dish.price > 0);
  const margin =
    priced.reduce((sum, { dish }) => sum + (dish.price - dish.costPrice!) / dish.price, 0) / (priced.length || 1);
  const written = meals.filter(({ lines }) => lines.length > 0).length;
  return (
    <View className="gap-3">
      <Row>
        <Tile look="black" label="Recipes" value={`${written}/${meals.length}`} note="Dishes with ingredients" />
        <Tile
          label="Left after food"
          value={priced.length > 0 ? `${Math.round(margin * 100)}%` : "--"}
          note="Of the price, on average"
        />
      </Row>
      <Columns least={320} most={3}>
        {rows.map((meal, i) => (
          <FadeUp key={meal.id} delay={Math.min(i, 6) * 40}>
            <MealCard meal={meal} onOpen={onOpen} />
          </FadeUp>
        ))}
      </Columns>
      {rows.length === 0 ? (
        <EmptyState className="py-12" icon={SearchX} title="Nothing found" description="Try another name." />
      ) : null}
    </View>
  );
}

const MealCard = memo(function MealCard({ meal, onOpen }: { meal: Meal; onOpen: (meal: Meal) => void }) {
  const { dish, lines, photo, portions } = meal;
  const share = dish.costPrice !== null && dish.price > 0 ? dish.costPrice / dish.price : null;
  return (
    <Pressable
      onPress={() => onOpen(meal)}
      accessibilityRole="button"
      accessibilityLabel={`Recipe of ${dish.name}`}
      className="flex-row items-center gap-4 rounded-[32px] border border-gray-100/60 bg-white p-3 pr-5 active:scale-[0.98]"
      style={styles.card}
    >
      <View className="h-[84px] w-[84px] overflow-hidden rounded-[24px] bg-gray-100">
        <ImageWithFallback source={photo} placeholderMode="vertical" containerClassName="h-full w-full" />
      </View>
      <View className="flex-1 gap-1.5">
        <Text numberOfLines={1} className="text-base font-bold tracking-tight text-[#1A1A1A]">
          {dish.name}
        </Text>
        <Text numberOfLines={1} className="text-[13px] font-medium text-gray-500">
          {share === null ? (
            `Sells for ${vnd(dish.price)}`
          ) : (
            <>
              Costs {vnd(dish.costPrice)},{" "}
              <Text className={`font-bold ${share > THIN ? "text-red-500" : "text-lime-600"}`}>
                {Math.round((1 - share) * 100)}% is left
              </Text>
            </>
          )}
        </Text>
        {lines.length === 0 ? (
          <Pill label="No recipe yet" tone="gray" />
        ) : portions === 0 ? (
          <Pill label="Cannot be cooked" tone="red" />
        ) : (
          <Pill
            label={`Enough for ${count(portions ?? 0, "portion")}`}
            tone={(portions ?? 0) < LOW_PORTIONS ? "amber" : "green"}
          />
        )}
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({ card: { boxShadow: "0 4px 25px rgba(0,0,0,0.03)" } });
