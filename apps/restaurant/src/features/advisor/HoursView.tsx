import React from "react";
import { Text, View } from "react-native";
import { Columns, EmptyState, FadeUp } from "@repo/app-ui";
import { Button, count, shortVnd } from "@repo/app-ui/kit";
import { Clock, Moon } from "@repo/ui";
import type { Briefing } from "@/services/restaurant-api/advisor";
import { Row, Tile } from "@/features/reports/ReportKit";
import { Heading, Meter, Surface } from "./AdvisorParts";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const hourText = (hour: number) => `${String(hour).padStart(2, "0")}:00–${String((hour + 1) % 24).padStart(2, "0")}:00`;

export function HoursView({ data, onHours }: { data: Briefing; onHours: () => void }) {
  const { missedHours, quietHours } = data;
  if (missedHours.length + quietHours.length === 0)
    return (
      <EmptyState
        className="py-16"
        icon={Clock}
        title="Your opening hours look right"
        description="Nobody seems to look for your store while it is closed."
      />
    );
  const most = Math.max(1, ...missedHours.map(({ profitPerWeek }) => profitPerWeek));
  const sum = (field: "ordersPerWeek" | "profitPerWeek") => missedHours.reduce((all, row) => all + row[field], 0);
  return (
    <View className="gap-3">
      <Columns>
        {missedHours.length > 0 ? (
          <View className="gap-3">
            <Row>
              <Tile
                look="black"
                label="Missed orders"
                value={String(Math.round(sum("ordersPerWeek")))}
                note="A week, while closed"
              />
              <Tile label="Missed profit" value={shortVnd(sum("profitPerWeek"))} note="A week, estimated" />
            </Row>
            <Heading title="When customers look and find you closed" />
            <Surface className="gap-5">
              {missedHours.map((row) => (
                <View key={`${row.day}-${row.hour}`} className="gap-2">
                  <View className="flex-row items-end justify-between gap-3">
                    <View className="flex-1">
                      <Text className="text-[15px] font-bold tracking-tight text-[#1A1A1A]">
                        {DAYS[row.day]}, {hourText(row.hour)}
                      </Text>
                      <Text className="mt-0.5 text-xs font-medium text-gray-500">
                        {count(Math.round(row.viewsPerWeek), "view")}, about{" "}
                        {count(Math.round(row.ordersPerWeek), "order")} a week
                      </Text>
                    </View>
                    <Text className="text-sm font-bold text-lime-600">+{shortVnd(row.profitPerWeek)}</Text>
                  </View>
                  <Meter value={row.profitPerWeek / most} color="#84CC16" />
                </View>
              ))}
            </Surface>
          </View>
        ) : null}
        {quietHours.length > 0 ? (
          <FadeUp delay={80}>
            <View className="gap-3">
              <Heading title="Hours that cost more than they bring" />
              <Surface className="gap-4">
                {quietHours.map((row) => (
                  <View key={row.hour} className="flex-row items-center gap-3">
                    <View className="h-10 w-10 items-center justify-center rounded-full bg-gray-100">
                      <Moon size={18} color="#4B5563" />
                    </View>
                    <View className="flex-1">
                      <Text className="text-[15px] font-bold text-[#1A1A1A]">{hourText(row.hour)}</Text>
                      <Text className="mt-0.5 text-xs font-medium text-gray-500">
                        Brings {shortVnd(row.profit)} an hour, staff costs {shortVnd(row.staffCost)}
                      </Text>
                    </View>
                  </View>
                ))}
              </Surface>
            </View>
          </FadeUp>
        ) : null}
      </Columns>
      {data.hoursNote ? (
        <Text className="px-3 text-xs font-medium leading-[18px] text-gray-400">{data.hoursNote}</Text>
      ) : null}
      <View className="flex-row pt-1">
        <Button look="plain" label="Change opening hours" icon={Clock} onPress={onHours} />
      </View>
    </View>
  );
}
