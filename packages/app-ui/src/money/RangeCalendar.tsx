import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { ChevronLeft, ChevronRight, Pressable, haptic, type LucideIcon } from "@repo/ui";
import { addDays, daysIn, longDay, monthOf, type Span } from "./spans";

const DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** The first day, and the last one as soon as that was tapped as well. */
export interface RangeDraft {
  from: string;
  to: string | null;
}

interface RangeCalendarProps {
  value: RangeDraft;
  onChange: (value: RangeDraft) => void;
  first: string;
  last: string;
}

/** A tap on the first day and one on the last. A third one begins again. */
export function RangeCalendar({ value, onChange, first, last }: RangeCalendarProps) {
  const [month, setMonth] = useState(() => monthOf(value.to ?? value.from));
  const { from, to } = value;
  // Somewhere else than in the calendar another range was chosen
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    const end = to ?? from;
    if (end < month.from || end > month.to) setMonth(monthOf(end));
  }

  const tap = (day: string) => {
    haptic.selection();
    // Another range, or its end lies before its beginning: this is the first day of it
    onChange(to !== null || day < from ? { from: day, to: null } : { from, to: day });
  };
  const turn = (Icon: LucideIcon, by: 1 | -1, label: string) => {
    const next = monthOf(month.from, by);
    const isOff = next.from > last || next.to < first;
    return (
      <Pressable
        onPress={() => setMonth(next)}
        disabled={isOff}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={label}
        className={`h-9 w-9 items-center justify-center rounded-full ${isOff ? "" : "bg-gray-100 active:scale-90"}`}
      >
        <Icon size={16} color={isOff ? "#D1D5DB" : "#374151"} strokeWidth={2.5} />
      </Pressable>
    );
  };

  const blanks = (new Date(`${month.from}T00:00:00Z`).getUTCDay() + 6) % 7;
  return (
    <View>
      <View className="mb-3 flex-row items-center justify-between">
        {turn(ChevronLeft, -1, "Previous month")}
        <Text className="text-[15px] font-bold text-[#1A1A1A]">
          {MONTHS[Number(month.from.slice(5, 7)) - 1]} {month.from.slice(0, 4)}
        </Text>
        {turn(ChevronRight, 1, "Next month")}
      </View>
      <View className="flex-row">
        {DAYS.map((day) => (
          <Text key={day} className="flex-1 py-1 text-center text-[10px] font-bold uppercase text-gray-400">
            {day}
          </Text>
        ))}
      </View>
      <View className="flex-row flex-wrap">
        {Array.from({ length: blanks }, (_, i) => (
          <View key={i} style={styles.day} />
        ))}
        {Array.from({ length: daysIn(month) }, (_, i) => {
          const day = addDays(month.from, i);
          const isOff = day < first || day > last;
          const isEnd = day === from || day === to;
          const isBetween = to !== null && day > from && day < to;
          const hasBand = to !== null && from !== to && (isEnd || isBetween);
          return (
            <Pressable
              key={day}
              onPress={() => tap(day)}
              disabled={isOff}
              accessibilityRole="button"
              accessibilityLabel={longDay(day)}
              accessibilityState={{ selected: isEnd || isBetween, disabled: isOff }}
              style={styles.day}
            >
              {hasBand ? (
                <View
                  className="absolute bg-lime-100"
                  style={[styles.band, day === from && styles.begins, day === to && styles.ends]}
                />
              ) : null}
              <View className={`h-10 w-10 items-center justify-center rounded-full ${isEnd ? "bg-lime-500" : ""}`}>
                <Text
                  className={`text-[13px] font-bold ${
                    isEnd ? "text-white" : isOff ? "text-gray-300" : isBetween ? "text-lime-800" : "text-gray-700"
                  }`}
                >
                  {i + 1}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  day: { width: "14.28%", height: 44, alignItems: "center", justifyContent: "center" },
  band: { left: 0, right: 0, top: 2, bottom: 2 },
  begins: { left: "50%" },
  ends: { right: "50%" },
});
