import React, { type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Choice, count, thousands, type Filters, type SortOptions } from "@repo/app-ui/kit";
import { ArrowDown, ArrowUp, Check, MotiView, Pressable, Star } from "@repo/ui";
import { Stars } from "./ReviewCard";

interface ReviewsPanelProps {
  average: number;
  total: number;
  unanswered: number;
  /** How many reviews there are with 1 to 5 stars. */
  countOf: Record<number, number>;
  stars: number | null;
  onStars: (stars: number | null) => void;
  filters: Filters;
  sort: SortOptions;
}

/** Beside the reviews on a tablet: what they come to, and everything they can be filtered and sorted by. */
export function ReviewsPanel(props: ReviewsPanelProps) {
  const { average, total, unanswered, countOf, stars, onStars, filters, sort } = props;
  const [field, direction] = sort.value.split(",");
  const isFiltered = stars !== null || filters.badges.length > 0;
  return (
    <View className="gap-3">
      <Box>
        <View className="flex-row items-center gap-4">
          <Text className="font-anton text-[44px] font-bold leading-[60px] text-[#1A1A1A]">{average.toFixed(1)}</Text>
          <View className="flex-1 gap-1.5">
            <Stars rating={Math.round(average)} size={16} />
            <Text className="text-[13px] font-semibold text-gray-500">{count(total, "review")}</Text>
          </View>
        </View>
        {unanswered > 0 ? (
          <Text className="mt-1 text-[13px] font-medium text-gray-400">{unanswered} without a response</Text>
        ) : null}
        <View className="mt-3 gap-0.5">
          {[5, 4, 3, 2, 1].map((n) => {
            const isOn = stars === n;
            return (
              <Pressable
                key={n}
                onPress={() => onStars(isOn ? null : n)}
                accessibilityRole="button"
                accessibilityLabel={`${n} stars, ${countOf[n]}`}
                accessibilityState={{ selected: isOn }}
                className={`-mx-2 h-10 flex-row items-center gap-2.5 rounded-2xl px-2.5 active:scale-[0.98] ${isOn ? "bg-lime-100" : ""}`}
              >
                <Text className={`w-2.5 text-[13px] font-bold ${isOn ? "text-lime-800" : "text-gray-600"}`}>{n}</Text>
                <Star size={13} color="#78C841" fill="#78C841" />
                <View className={`h-2 flex-1 overflow-hidden rounded-full ${isOn ? "bg-white" : "bg-gray-100"}`}>
                  <MotiView
                    from={{ width: "0%" }}
                    animate={{ width: `${total > 0 ? ((countOf[n] ?? 0) / total) * 100 : 0}%` }}
                    transition={{ type: "timing", duration: 600 }}
                    className="h-2 rounded-full bg-lime-500"
                  />
                </View>
                <Text
                  className={`min-w-[22px] text-right text-xs font-bold ${isOn ? "text-lime-800" : "text-gray-400"}`}
                >
                  {thousands(countOf[n] ?? 0)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Box>
      {filters.groups.map((group) => (
        <Box key={group.id} title={group.label}>
          <View className="flex-row flex-wrap gap-2">
            {group.options?.map(({ value, label }) => {
              const isOn = !!filters.values[group.id]?.includes(value);
              return (
                <Choice
                  key={value}
                  label={label}
                  isOn={isOn}
                  icon={isOn ? Check : undefined}
                  onPress={() => filters.apply((all) => ({ ...all, [group.id]: isOn ? [] : [value] }))}
                />
              );
            })}
          </View>
        </Box>
      ))}
      <Box title="Sort by">
        <View className="flex-row flex-wrap gap-2">
          {sort.fields.map(({ value, label }) => {
            const isOn = value === field;
            return (
              <Choice
                key={value}
                label={label}
                isOn={isOn}
                icon={isOn ? (direction === "asc" ? ArrowUp : ArrowDown) : undefined}
                onPress={() => sort.onChange(`${value},${isOn && direction === "desc" ? "asc" : "desc"}`)}
              />
            );
          })}
        </View>
      </Box>
      {isFiltered ? (
        <Pressable
          onPress={filters.reset}
          accessibilityRole="button"
          className="h-11 items-center justify-center rounded-2xl active:opacity-60"
        >
          <Text className="text-[13px] font-bold text-gray-500">Clear all filters</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const Box = ({ title, children }: { title?: string; children: ReactNode }) => (
  <View className="rounded-[28px] border border-gray-100/60 bg-white p-4" style={styles.box}>
    {title ? <Text className="mb-3 text-sm font-bold tracking-tight text-[#1A1A1A]">{title}</Text> : null}
    {children}
  </View>
);

const styles = StyleSheet.create({ box: { boxShadow: "0 4px 25px rgba(0,0,0,0.03)" } });
