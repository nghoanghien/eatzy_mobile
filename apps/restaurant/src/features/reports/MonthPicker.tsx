import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { PickerButton } from "@repo/app-ui/kit";
import { Calendar, ChevronLeft, ChevronRight, MotiView, Pressable, type LucideIcon } from "@repo/ui";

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
    <PickerButton icon={Calendar} label="Period" value={`${SHORT[value.month]} ${value.year}`} width={288} isPrebuilt>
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

/** Looks like the list of reports next to it. */
function Months({ value, onChoose }: { value: Month; onChoose: (month: Month) => void }) {
  const [year, setYear] = useState(value.year);
  /** Where the months of another year come from. */
  const [side, setSide] = useState(0);
  const now = thisMonth();
  const turn = (Icon: LucideIcon, by: 1 | -1, label: string) => {
    const isOff = by > 0 && year >= now.year;
    return (
      <Pressable
        onPress={() => {
          setSide(by);
          setYear(year + by);
        }}
        disabled={isOff}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={label}
        className={`h-9 w-9 items-center justify-center rounded-full ${isOff ? "" : "bg-white active:scale-90"}`}
        style={isOff ? undefined : styles.turn}
      >
        <Icon size={16} color={isOff ? "#D1D5DB" : "#374151"} strokeWidth={2.5} />
      </Pressable>
    );
  };
  return (
    <View className="gap-1.5 p-1.5">
      <View className="h-12 flex-row items-center justify-between rounded-[22px] bg-gray-100/80 px-1.5">
        {turn(ChevronLeft, -1, "Previous year")}
        <Text className="text-[15px] font-bold text-gray-900">{year}</Text>
        {turn(ChevronRight, 1, "Next year")}
      </View>
      <MotiView
        key={year}
        from={{ opacity: side ? 0 : 1, translateX: side * 16 }}
        animate={{ opacity: 1, translateX: 0 }}
        transition={{ type: "timing", duration: 180 }}
        className="flex-row flex-wrap"
      >
        {SHORT.map((name, month) => {
          const isOn = value.year === year && value.month === month;
          const isNow = now.year === year && now.month === month;
          const isAhead = year === now.year && month > now.month;
          return (
            <Pressable
              key={name}
              onPress={() => onChoose({ year, month })}
              disabled={isAhead}
              accessibilityRole="button"
              accessibilityLabel={`${name} ${year}${isNow ? ", this month" : ""}`}
              accessibilityState={{ selected: isOn, disabled: isAhead }}
              className={`h-11 w-1/3 items-center justify-center rounded-[20px] ${isOn ? "bg-lime-50" : "active:bg-gray-50"}`}
            >
              <Text
                className={`text-[13px] font-bold ${
                  isOn ? "text-lime-700" : isAhead ? "text-gray-300" : "text-gray-600"
                }`}
              >
                {name}
              </Text>
              {isNow ? <View className="absolute bottom-1.5 h-1 w-1 rounded-full bg-lime-500" /> : null}
            </Pressable>
          );
        })}
      </MotiView>
    </View>
  );
}

const styles = StyleSheet.create({ turn: { boxShadow: "0 1px 3px rgba(0,0,0,0.08)" } });
