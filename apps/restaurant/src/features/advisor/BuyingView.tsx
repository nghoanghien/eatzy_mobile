import React from "react";
import { Text, View } from "react-native";
import { Columns, EmptyState, FadeUp } from "@repo/app-ui";
import { Button, Pill, openPage, shortVnd, vnd } from "@repo/app-ui/kit";
import { Boxes, Clock, PackageCheck, TrendingDown, Truck, type LucideIcon } from "@repo/ui";
import type { Briefing, PurchaseItem } from "@/services/restaurant-api/advisor";
import { Row, Tile } from "@/features/reports/ReportKit";
import { quantity } from "@/features/inventory/units";
import { Heading, Meter, Surface } from "./AdvisorParts";

/** A week on the shelf is a full meter. */
const FULL_DAYS = 7;

const stateOf = (item: PurchaseItem) =>
  item.isUrgent
    ? ({ label: "Order today", tone: "red", color: "#EF4444" } as const)
    : item.isTooMuch
      ? ({ label: "More than enough", tone: "blue", color: "#3B82F6" } as const)
      : item.suggestedQty > 0
        ? ({ label: "Order soon", tone: "amber", color: "#F59E0B" } as const)
        : ({ label: "Enough", tone: "green", color: "#84CC16" } as const);

const daysText = (days: number | null) =>
  days === null
    ? "No use yet"
    : days <= 0
      ? "None left"
      : days < 1
        ? "Less than a day left"
        : `${Math.round(days)} ${Math.round(days) === 1 ? "day" : "days"} left`;

export function BuyingView({ data }: { data: Briefing }) {
  const items = data.purchasing;
  if (items.length === 0)
    return (
      <EmptyState
        className="py-16"
        icon={PackageCheck}
        title="Nothing to buy yet"
        description="Add your ingredients and recipes, and the advisor works out what to order."
        buttonText="Open stock"
        onButtonPress={() => openPage("inventory")}
      />
    );
  const toOrder = items.filter(({ suggestedQty }) => suggestedQty > 0);
  return (
    <View className="gap-3">
      <Row>
        <Tile
          look="black"
          label="To order"
          value={String(toOrder.length)}
          note={`${items.filter(({ isUrgent }) => isUrgent).length} of them today`}
        />
        <Tile
          label="Will cost"
          value={shortVnd(toOrder.reduce((sum, { cost }) => sum + cost, 0))}
          note="At your last prices"
        />
      </Row>
      <Columns>
        {items.map((item, i) => (
          <FadeUp key={item.ingredientId} delay={Math.min(i, 5) * 50}>
            <PurchaseCard item={item} />
          </FadeUp>
        ))}
      </Columns>
      {data.drifts.length > 0 ? (
        <>
          <Heading title="Used more than planned" />
          <Surface className="gap-4">
            {data.drifts.map((drift) => (
              <View key={drift.ingredientId} className="flex-row items-center gap-3">
                <View className="h-10 w-10 items-center justify-center rounded-full bg-red-50">
                  <TrendingDown size={18} color="#EF4444" />
                </View>
                <View className="flex-1">
                  <Text className="text-sm font-bold text-[#1A1A1A]">{drift.name}</Text>
                  <Text className="mt-0.5 text-xs font-medium text-gray-500">
                    {Math.round(drift.recentRate * 100)}% lost lately, usually {Math.round(drift.usualRate * 100)}%
                  </Text>
                </View>
              </View>
            ))}
          </Surface>
        </>
      ) : null}
      <View className="flex-row pt-1">
        <Button look="plain" label="Open stock" icon={Boxes} onPress={() => openPage("inventory")} />
      </View>
    </View>
  );
}

function PurchaseCard({ item }: { item: PurchaseItem }) {
  const state = stateOf(item);
  return (
    <Surface className="gap-3.5">
      <View className="flex-row items-center gap-3">
        <View className="flex-1">
          <Text numberOfLines={1} className="text-base font-bold tracking-tight text-[#1A1A1A]">
            {item.name}
          </Text>
          <Text className="mt-0.5 text-xs font-medium text-gray-500">
            {quantity(item.onHand, item.unit)} here, {quantity(item.dailyNeed, item.unit)} a day
          </Text>
        </View>
        <Pill label={state.label} tone={state.tone} />
      </View>
      <View className="gap-1.5">
        <Meter
          value={(item.daysLeft ?? 0) / FULL_DAYS}
          color={state.color}
          mark={item.leadTimeDays > 0 ? item.leadTimeDays / FULL_DAYS : undefined}
        />
        <Text className="text-xs font-semibold text-gray-500">
          {daysText(item.daysLeft)}
          {item.leadTimeDays > 0 ? (
            <Text className="font-medium text-gray-400">
              , a delivery takes {item.leadTimeDays} {item.leadTimeDays === 1 ? "day" : "days"}
            </Text>
          ) : null}
        </Text>
      </View>
      {item.suggestedQty > 0 ? (
        <View className="gap-2.5 rounded-[24px] bg-gray-50 p-4">
          <View className="flex-row items-end justify-between gap-3">
            <Text className="text-[13px] font-bold text-gray-500">Order</Text>
            <Text className="text-lg font-bold tracking-tight text-[#1A1A1A]">
              {quantity(item.suggestedQty, item.unit)}
              <Text className="text-[13px] font-semibold text-gray-500"> · {vnd(item.cost)}</Text>
            </Text>
          </View>
          {item.supplier ? <Line icon={Truck} text={item.supplier} /> : null}
          {item.orderCutoff ? (
            <Line icon={Clock} text={`Order before ${item.orderCutoff}`} isWarning={item.isUrgent} />
          ) : null}
        </View>
      ) : null}
    </Surface>
  );
}

const Line = ({ icon: Icon, text, isWarning }: { icon: LucideIcon; text: string; isWarning?: boolean }) => (
  <View className="flex-row items-center gap-2">
    <Icon size={14} color={isWarning ? "#EF4444" : "#9CA3AF"} />
    <Text className={`flex-1 text-[13px] font-semibold ${isWarning ? "text-red-600" : "text-gray-600"}`}>{text}</Text>
  </View>
);
