import React, { memo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Columns, EmptyState, FadeUp } from "@repo/app-ui";
import { Pill, Segmented, ago, count, shortVnd } from "@repo/app-ui/kit";
import { ChevronRight, Package, Pressable, SearchX, TrendingDown } from "@repo/ui";
import { Meter, Heading, Surface } from "@/features/advisor/AdvisorParts";
import { CHOICE_WIDTH, Centred, Figures, Tile } from "@/features/reports/ReportKit";
import { LOW_PORTIONS, type StockState } from "./kitchen";
import { quantity } from "./units";
import type { StockItem, StoreOps } from "./useStoreOps";

const STATES: Record<StockState, { label: string; color: string }> = {
  out: { label: "None left", color: "#EF4444" },
  low: { label: "Running low", color: "#F59E0B" },
  enough: { label: "Enough", color: "#84CC16" },
};
const ORDER: StockState[] = ["out", "low", "enough"];

interface StockViewProps {
  ops: StoreOps;
  search: string;
  onOpen: (item: StockItem) => void;
  onAdd: () => void;
}

export function StockView({ ops, search, onOpen, onAdd }: StockViewProps) {
  const [part, setPart] = useState<"all" | "low">("all");
  const { items, losses } = ops;
  if (items.length === 0)
    return (
      <EmptyState
        className="py-16"
        icon={Package}
        title="No ingredients yet"
        description="Add what you buy most, then say how much of it goes into each dish."
        buttonText="Add one"
        onButtonPress={onAdd}
      />
    );
  const short = items.filter(({ state }) => state !== "enough");
  const wanted = search.toLowerCase();
  // Those that are not wanted stay built, and are only taken out of the layout
  const isWanted = ({ state }: StockItem) => part === "all" || state !== "enough";
  const rows = items
    .filter(({ ingredient }) => ingredient.name.toLowerCase().includes(wanted))
    .sort((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state));
  const lost = losses.filter(({ diffRate }) => diffRate >= 0.02).sort((a, b) => b.diffRate - a.diffRate);
  return (
    <View className="gap-3">
      <Figures>
        <Tile
          label="In stock"
          value={shortVnd(
            items.reduce((sum, { onHand, ingredient }) => sum + Math.max(0, onHand) * ingredient.unitCost, 0),
          )}
          note={count(items.length, "ingredient")}
        />
        <Tile
          label="To order"
          value={String(short.length)}
          note={
            short.length > 0 ? `${items.filter(({ state }) => state === "out").length} have run out` : "All is there"
          }
        />
      </Figures>
      <Centred most={CHOICE_WIDTH}>
        <Segmented
          segments={[
            { id: "all", label: "All", count: items.length },
            { id: "low", label: "Running low", count: short.length },
          ]}
          value={part}
          onChange={setPart}
        />
      </Centred>
      <Columns least={320} most={3} stackGap={8}>
        {rows.map((item, i) => (
          <View key={item.id} style={isWanted(item) ? undefined : styles.out}>
            <FadeUp delay={Math.min(i, 6) * 40}>
              <StockCard item={item} onOpen={onOpen} />
            </FadeUp>
          </View>
        ))}
      </Columns>
      {rows.some(isWanted) ? null : (
        <EmptyState
          className="py-12"
          icon={SearchX}
          title={wanted ? "Nothing found" : "Nothing is running low"}
          description={wanted ? "Try another name." : "Every ingredient is there for a while."}
        />
      )}
      {part === "all" && !wanted && lost.length > 0 ? (
        <>
          <Heading title="Missing when counted" note="Last 30 days" />
          <Surface className="gap-4">
            {lost.map((loss) => {
              const unit = ops.ingredientsById.get(loss.ingredientId)?.unit ?? "";
              return (
                <View key={loss.ingredientId} className="flex-row items-center gap-3">
                  <View className="h-10 w-10 items-center justify-center rounded-full bg-red-50">
                    <TrendingDown size={18} color="#EF4444" />
                  </View>
                  <View className="flex-1">
                    <Text numberOfLines={1} className="text-sm font-bold text-[#1A1A1A]">
                      {loss.name}
                    </Text>
                    <Text className="mt-0.5 text-xs font-medium text-gray-500">
                      {quantity(-loss.diff, unit)} less than the recipes say
                    </Text>
                  </View>
                  <Text className="text-sm font-bold text-red-500">{Math.round(loss.diffRate * 100)}%</Text>
                </View>
              );
            })}
          </Surface>
        </>
      ) : null}
    </View>
  );
}

const StockCard = memo(function StockCard({ item, onOpen }: { item: StockItem; onOpen: (item: StockItem) => void }) {
  const { ingredient, onHand, portions, state, countedAt, supplier } = item;
  const { label, color } = STATES[state];
  // Three times the point where it runs low is a full meter
  const fill =
    portions === null
      ? ingredient.packSize
        ? onHand / (ingredient.packSize * 3)
        : onHand > 0
          ? 1
          : 0
      : portions / (LOW_PORTIONS * 3);
  return (
    <Pressable
      onPress={() => onOpen(item)}
      accessibilityRole="button"
      accessibilityLabel={`${ingredient.name}, ${quantity(onHand, ingredient.unit)}, ${label}`}
      className="gap-3 rounded-[32px] border border-gray-100/60 bg-white p-5 active:scale-[0.98]"
      style={styles.card}
    >
      <View>
        <View className="flex-row items-center gap-3">
          <Text numberOfLines={1} className="flex-1 text-base font-bold tracking-tight text-[#1A1A1A]">
            {ingredient.name}
          </Text>
          {state === "out" ? <Pill label={label} tone="red" /> : null}
        </View>
        {/* Below the pill: with the name of the supplier it takes the whole width */}
        <Text numberOfLines={2} className="mt-0.5 text-xs font-medium leading-[17px] text-gray-500">
          {countedAt ? `Counted ${ago(countedAt)}` : "Never counted"}
          {supplier ? `, from ${supplier.name}` : ""}
        </Text>
      </View>
      <Meter value={fill} color={color} />
      <View className="flex-row items-end justify-between">
        <Text className="font-anton text-xl font-bold leading-[29px] text-[#1A1A1A]">
          {quantity(onHand, ingredient.unit)}
        </Text>
        <View className="flex-row items-center gap-1 pb-0.5">
          <Text className="text-[13px] font-semibold text-gray-500">
            {portions === null ? "In no recipe yet" : `About ${count(portions, "portion")}`}
          </Text>
          <ChevronRight size={16} color="#9CA3AF" />
        </View>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  out: { display: "none" },
  card: { boxShadow: "0 4px 25px rgba(0,0,0,0.03)" },
});
