import React, { useState } from "react";
import { Text, View } from "react-native";
import { PickerButton } from "@repo/app-ui/kit";
import { Calendar, ChevronLeft, ChevronRight, Pressable, type LucideIcon } from "@repo/ui";

const SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export interface Month {
  year: number;
  /** 0 to 11 */
  month: number;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Its first and its last day. */
export function daysOf({ year, month }: Month) {
  const start = `${year}-${pad(month + 1)}-`;
  return { from: `${start}01`, to: `${start}${pad(new Date(Date.UTC(year, month + 1, 0)).getUTCDate())}` };
}

export function thisMonth(now = Date.now()): Month {
  // In Vietnam, whatever the phone is set to
  const day = new Date(now + 7 * 3_600_000);
  return { year: day.getUTCFullYear(), month: day.getUTCMonth() };
}

export function MonthPicker({ value, onChange }: { value: Month; onChange: (month: Month) => void }) {
  return (
    <PickerButton icon={Calendar} label="Period" value={`${SHORT[value.month]} ${value.year}`} width={320} isPrebuilt>
      {(close) => (
        <Months
          value={value}
          onChoose={(month) => {
            close();
            onChange(month);
          }}
        />
      )}
    </PickerButton>
  );
}

function Months({ value, onChoose }: { value: Month; onChoose: (month: Month) => void }) {
  const [year, setYear] = useState(value.year);
  const now = thisMonth();
  const turn = (Icon: LucideIcon, by: number, label: string) => (
    <Pressable
      onPress={() => setYear((y) => y + by)}
      disabled={by > 0 && year >= now.year}
      hitSlop={8}
      accessibilityLabel={label}
      className={`h-9 w-9 items-center justify-center rounded-full border border-gray-100 bg-white active:bg-gray-50 ${
        by > 0 && year >= now.year ? "opacity-30" : ""
      }`}
    >
      <Icon size={16} color="#6B7280" />
    </Pressable>
  );
  return (
    <View className="p-4">
      <View className="mb-3 flex-row items-center justify-between">
        {turn(ChevronLeft, -1, "Previous year")}
        <Text className="font-anton text-xl font-bold leading-[28px] tracking-wide text-gray-800">{year}</Text>
        {turn(ChevronRight, 1, "Next year")}
      </View>
      <View className="flex-row flex-wrap">
        {SHORT.map((name, month) => {
          const isOn = value.year === year && value.month === month;
          const isNow = now.year === year && now.month === month;
          const isAhead = year === now.year && month > now.month;
          return (
            <View key={name} className="w-1/3 p-1">
              <Pressable
                onPress={() => onChoose({ year, month })}
                disabled={isAhead}
                accessibilityRole="button"
                accessibilityState={{ selected: isOn }}
                className={`h-11 items-center justify-center rounded-2xl border ${
                  isOn
                    ? "border-lime-500 bg-lime-500"
                    : isNow
                      ? "border-lime-200 bg-lime-50"
                      : "border-gray-100 bg-white active:bg-gray-50"
                } ${isAhead ? "opacity-30" : ""}`}
              >
                <Text
                  className={`text-xs font-bold ${isOn ? "text-white" : isNow ? "text-lime-700" : "text-gray-600"}`}
                >
                  {name}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}
