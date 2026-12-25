import React, { memo } from "react";
import { StyleSheet, View } from "react-native";
import { Columns, EmptyState, FadeUp } from "@repo/app-ui";
import { count, vnd } from "@repo/app-ui/kit";
import { ChefHat, Pressable, SearchX } from "@repo/ui";
import { DISH_HEIGHT, DishFace, EditMark } from "@/features/menu/DishRow";
import { Figures, Tile } from "@/features/reports/ReportKit";
import { LOW_PORTIONS } from "./kitchen";
import type { Meal, StoreOps } from "./useStoreOps";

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
      <Figures>
        <Tile label="Recipes" value={`${written}/${meals.length}`} note="With ingredients" />
        <Tile
          label="Left after food"
          value={priced.length > 0 ? `${Math.round(margin * 100)}%` : "--"}
          note="Of the price"
        />
      </Figures>
      <Columns least={340} stackGap={8}>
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
  const left = share === null ? null : `${Math.round((1 - share) * 100)}% is left`;
  return (
    <Pressable
      onPress={() => onOpen(meal)}
      accessibilityRole="button"
      accessibilityLabel={`Recipe of ${dish.name}`}
      className="active:scale-[0.98]"
      style={styles.card}
    >
      <DishFace
        photo={photo}
        name={dish.name}
        note={left ? `Costs ${vnd(dish.costPrice)}, ${left}` : "What it costs is not known yet"}
        price={dish.price}
        chip={lines.length === 0 ? "No recipe yet" : count(portions ?? 0, "portion")}
        isLow={portions !== null && portions < LOW_PORTIONS}
        outText={lines.length > 0 && portions === 0 ? "Cannot be cooked" : undefined}
      />
      <View className="absolute bottom-3 right-3">
        <EditMark />
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({ card: { height: DISH_HEIGHT } });
