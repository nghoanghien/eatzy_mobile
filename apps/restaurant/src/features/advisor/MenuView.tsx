import React, { useState } from "react";
import { Text, View } from "react-native";
import { Columns, EmptyState, FadeUp, useIsTablet } from "@repo/app-ui";
import { count, shortVnd, vnd } from "@repo/app-ui/kit";
import { MotiView, Plus, Pressable, Tag, UtensilsCrossed, haptic } from "@repo/ui";
import type { Briefing, MenuClass, MenuItemInsight } from "@/services/restaurant-api/advisor";
import { Centred } from "@/features/reports/ReportKit";
import { Heading, Surface } from "./AdvisorParts";

/** On a tablet: all four kinds in one row, and the dishes when nothing stands next to them. */
export const KINDS_WIDTH = 840;
const DISHES_WIDTH = 840;

/** Sells well or not, against earns well or not. */
const KINDS: { kind: MenuClass; name: string; meaning: string; back: string; ink: string; edge: string }[] = [
  { kind: "Star", name: "Winners", meaning: "Sell and earn well", back: "#ECFCCB", ink: "#3F6212", edge: "#84CC16" },
  {
    kind: "Plowhorse",
    name: "Crowd pullers",
    meaning: "Sell well, earn little",
    back: "#DBEAFE",
    ink: "#1E40AF",
    edge: "#60A5FA",
  },
  {
    kind: "Puzzle",
    name: "Hidden gems",
    meaning: "Earn well, sell little",
    back: "#FEF3C7",
    ink: "#92400E",
    edge: "#FBBF24",
  },
  { kind: "Dog", name: "Weak ones", meaning: "Sell and earn little", back: "#F3F4F6", ink: "#4B5563", edge: "#9CA3AF" },
];

export function MenuView({ data }: { data: Briefing }) {
  const { menu, prices, combos } = data;
  const isTablet = useIsTablet();
  const [kind, setKind] = useState<MenuClass>(
    () => KINDS.find((group) => menu.some((item) => item.kind === group.kind))?.kind ?? "Star",
  );
  if (menu.length + prices.length + combos.length === 0)
    return (
      <EmptyState
        className="py-16"
        icon={UtensilsCrossed}
        title="No advice on the menu yet"
        description="It comes after a few weeks of orders."
      />
    );
  const chosen = KINDS.find((group) => group.kind === kind)!;
  const dishes = menu.filter((item) => item.kind === kind);
  const tile = (group: (typeof KINDS)[number]) => {
    const isOn = group.kind === kind;
    const amount = menu.filter((item) => item.kind === group.kind).length;
    return (
      <Pressable
        key={group.kind}
        onPress={() => {
          haptic.selection();
          setKind(group.kind);
        }}
        accessibilityRole="tab"
        accessibilityState={{ selected: isOn }}
        accessibilityLabel={`${group.name}, ${amount}. ${group.meaning}`}
        className="flex-1 rounded-[24px] border-4 p-3.5 active:scale-[0.98]"
        style={{ backgroundColor: group.back, borderColor: isOn ? group.edge : group.back }}
      >
        <View className="flex-row items-center justify-between">
          <Text className="text-sm font-bold tracking-tight" style={{ color: group.ink }}>
            {group.name}
          </Text>
          <Text className="font-anton text-lg font-bold leading-[27px]" style={{ color: group.ink }}>
            {amount}
          </Text>
        </View>
        <Text className="mt-0.5 text-xs font-medium" style={{ color: group.ink }}>
          {group.meaning}
        </Text>
      </Pressable>
    );
  };
  const page = (
    <Columns>
      {menu.length > 0 ? (
        <Surface className={isTablet ? "py-2" : "gap-2"}>
          {isTablet ? null : (
            <>
              <View className="flex-row gap-2">{KINDS.slice(0, 2).map(tile)}</View>
              <View className="flex-row gap-2">{KINDS.slice(2).map(tile)}</View>
            </>
          )}
          <MotiView
            key={kind}
            from={{ opacity: 0, translateY: 10 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: "timing", duration: 220 }}
            className={isTablet ? "" : "pt-2"}
          >
            {dishes.length > 0 ? (
              dishes.map((item, i) => <Dish key={item.dishId} item={item} hasLine={i > 0} />)
            ) : (
              <Text className="py-5 text-center text-[13px] font-medium text-gray-500">
                No dish is one of the {chosen.name.toLowerCase()}.
              </Text>
            )}
          </MotiView>
        </Surface>
      ) : null}
      {prices.length > 0 ? (
        <FadeUp delay={80}>
          <View className="gap-3">
            <Heading title="Offers worth a try" />
            {prices.map((idea) => (
              <Surface key={`${idea.dishId}-${idea.date}`} className="flex-row items-center gap-4">
                <View className="h-14 w-14 items-center justify-center rounded-[20px] bg-lime-100">
                  <Tag size={14} color="#4D7C0F" />
                  <Text className="text-sm font-bold text-lime-800">−{Math.round(idea.discountPct)}%</Text>
                </View>
                <View className="flex-1">
                  <Text numberOfLines={1} className="text-[15px] font-bold text-[#1A1A1A]">
                    {idea.name}
                  </Text>
                  <Text className="mt-0.5 text-[13px] font-medium leading-[19px] text-gray-500">
                    About <Text className="font-bold text-lime-600">+{shortVnd(idea.profit)}</Text> profit that day, at
                    worst {idea.worstProfit > 0 ? "+" : ""}
                    {shortVnd(idea.worstProfit)}
                  </Text>
                </View>
              </Surface>
            ))}
          </View>
        </FadeUp>
      ) : null}
      {combos.length > 0 ? (
        <FadeUp delay={140}>
          <View className="gap-3">
            <Heading title="Bought together" note="Good for a combo" />
            <Surface className="py-2">
              {combos.map((combo, i) => (
                <View
                  key={combo.items.join("+")}
                  className={`gap-1.5 py-3.5 ${i > 0 ? "border-t border-gray-100" : ""}`}
                >
                  <View className="flex-row flex-wrap items-center gap-2">
                    {combo.items.map((name, at) => (
                      <React.Fragment key={name}>
                        {at > 0 ? <Plus size={13} color="#9CA3AF" strokeWidth={3} /> : null}
                        <Text className="text-[15px] font-bold tracking-tight text-[#1A1A1A]">{name}</Text>
                      </React.Fragment>
                    ))}
                  </View>
                  <Text className="text-[13px] font-medium text-gray-500">
                    {Math.round(combo.confidence * 100)}% of those who order the first also take the second
                  </Text>
                </View>
              ))}
            </Surface>
          </View>
        </FadeUp>
      ) : null}
    </Columns>
  );
  if (!isTablet || menu.length === 0) return page;
  return (
    <View className="gap-3">
      <Centred most={KINDS_WIDTH}>
        <View className="flex-row gap-2">{KINDS.map(tile)}</View>
      </Centred>
      {prices.length + combos.length > 0 ? page : <Centred most={DISHES_WIDTH}>{page}</Centred>}
    </View>
  );
}

const Dish = ({ item, hasLine }: { item: MenuItemInsight; hasLine: boolean }) => (
  <View className={`gap-1 py-3 ${hasLine ? "border-t border-gray-100" : ""}`}>
    <View className="flex-row items-center justify-between gap-3">
      <Text numberOfLines={1} className="flex-1 text-[15px] font-bold tracking-tight text-[#1A1A1A]">
        {item.name}
      </Text>
      <Text className="text-[13px] font-bold text-gray-700">{count(item.qty, "sold", "sold")}</Text>
    </View>
    <Text className="text-[13px] font-medium leading-[19px] text-gray-500">
      Earns {vnd(item.margin)} each. {item.tip}
    </Text>
  </View>
);
