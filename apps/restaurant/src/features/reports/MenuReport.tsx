import React, { useState } from "react";
import { Text, View } from "react-native";
import { Columns } from "@repo/app-ui";
import { Donut, Segmented, count, shortVnd, thousands } from "@repo/app-ui/kit";
import { Minus, MotiView, ShoppingCart, Star, TrendingDown, TrendingUp } from "@repo/ui";
import type { MenuReport as MenuReportData } from "@/services/restaurant-api/reports";
import { Panel, Tile, Tiles } from "./ReportKit";

const COLORS = ["#84CC16", "#1A1A1A", "#3B82F6", "#8B5CF6", "#EC4899"];
const OTHER = "#9CA3AF";

type Dish = MenuReportData["topSellingDishes"][number];

export function MenuReport({ data }: { data: MenuReportData }) {
  const [view, setView] = useState<"top" | "low">("top");
  const categories = [...data.categoryBreakdown].sort((a, b) => b.totalRevenue - a.totalRevenue);
  const revenue = categories.reduce((sum, { totalRevenue }) => sum + totalRevenue, 0);
  // More colours than that cannot be told apart
  const rest = categories.slice(COLORS.length);
  const slices = [
    ...categories.slice(0, COLORS.length).map(({ categoryName, totalRevenue }, i) => ({
      label: categoryName,
      value: totalRevenue,
      color: COLORS[i]!,
      text: shortVnd(totalRevenue),
    })),
    ...(rest.length
      ? [rest.reduce((sum, { totalRevenue }) => sum + totalRevenue, 0)].map((value) => ({
          label: `${rest.length} more`,
          value,
          color: OTHER,
          text: shortVnd(value),
        }))
      : []),
  ];
  const dishes = view === "top" ? data.topSellingDishes : data.lowPerformingDishes;
  return (
    <View className="gap-2">
      <Tiles>
        <Tile label="Total dishes" value={thousands(data.totalDishes)} />
        <Tile label="On sale" value={thousands(data.activeDishes)} />

        <Tile label="Out of stock" value={thousands(data.outOfStockDishes)} />
        <Tile look="black" label="Total revenue" value={shortVnd(revenue)} />
      </Tiles>
      <Columns gap={8}>
        <Panel title="Revenue by category">
          <Donut
            slices={slices}
            center={shortVnd(revenue)}
            caption={count(categories.length, "category").replace(/ys$/, "ies")}
          />
        </Panel>
        <Panel title={view === "top" ? "Best sellers" : "Needs improvement"}>
          <Segmented
            segments={[
              { id: "top", label: "Best sellers" },
              { id: "low", label: "Needs improvement" },
            ]}
            value={view}
            onChange={setView}
          />
          <MotiView
            key={view}
            from={{ opacity: 0, translateY: 10 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: "timing", duration: 220 }}
            className="gap-2.5"
          >
            {dishes.map((dish, i) => (
              <DishRow key={dish.dishId} dish={dish} rank={view === "top" ? i + 1 : undefined} />
            ))}
            {dishes.length === 0 ? (
              <Text className="py-6 text-center text-sm font-medium text-gray-400">Nothing here yet</Text>
            ) : null}
          </MotiView>
        </Panel>
      </Columns>
    </View>
  );
}

function DishRow({ dish, rank }: { dish: Dish; rank?: number }) {
  return (
    <View className="gap-1.5 rounded-[24px] bg-gray-200/40 p-4">
      <View className="flex-row items-center gap-2">
        {rank ? (
          <View className="h-6 w-6 items-center justify-center rounded-full bg-[#1A1A1A]">
            <Text className="text-[10px] font-bold leading-[14px] text-white">#{rank}</Text>
          </View>
        ) : null}
        <Text numberOfLines={1} className="flex-1 text-sm font-bold tracking-tight text-[#1A1A1A]">
          {dish.dishName}
        </Text>
        <Trend dish={dish} />
      </View>
      <Text numberOfLines={1} className="text-[11px] font-semibold text-gray-400">
        {dish.categoryName}
      </Text>
      <View className="mt-1 flex-row items-center gap-4 border-t border-black/5 pt-2">
        <View className="flex-row items-center gap-1">
          <ShoppingCart size={12} color="#6B7280" />
          <Text className="text-[11px] font-semibold text-gray-500">{thousands(dish.totalOrdered)} sold</Text>
        </View>
        {dish.reviewCount > 0 ? (
          <View className="flex-row items-center gap-1">
            <Star size={12} color="#FACC15" fill="#FACC15" />
            <Text className="text-[11px] font-semibold text-gray-500">{dish.averageRating.toFixed(1)}</Text>
          </View>
        ) : null}
        <Text className="flex-1 text-right text-xs font-bold text-lime-600">{shortVnd(dish.totalRevenue)}</Text>
      </View>
    </View>
  );
}

const TRENDS = {
  up: { icon: TrendingUp, ink: "#16A34A", back: "bg-green-100" },
  down: { icon: TrendingDown, ink: "#DC2626", back: "bg-red-100" },
  same: { icon: Minus, ink: "#4B5563", back: "bg-gray-100" },
};

function Trend({ dish: { trend, trendPercent } }: { dish: Dish }) {
  if (trend == null || trendPercent == null) return null;
  const { icon: Icon, ink, back } = trend === "up" ? TRENDS.up : trend === "down" ? TRENDS.down : TRENDS.same;
  return (
    <View className={`flex-row items-center gap-1 rounded-full px-2 py-1 ${back}`}>
      <Icon size={12} color={ink} />
      <Text className="text-[11px] font-bold leading-[14px]" style={{ color: ink }}>
        {trend === "up" ? "+" : ""}
        {trendPercent.toFixed(1)}%
      </Text>
    </View>
  );
}
