import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { CalendarRange, Check, type useOverlayState } from "@repo/ui";
import { Button } from "../kit/Button";
import { Card, MICRO } from "../kit/Details";
import { count } from "../kit/format";
import { Sheet, closable } from "../kit/Sheet";
import { useIdleReady } from "../hooks/useIdleReady";
import { Chip } from "./Chip";
import { RangeCalendar, type RangeDraft } from "./RangeCalendar";
import { daysIn, firstDayOf, longDay, quickRanges, type Span } from "./spans";

interface RangeSheetProps {
  state: ReturnType<typeof useOverlayState>;
  today: string;
  value: Span;
  onApply: (range: Span) => void;
}

/** The days that a report is about. Nothing changes in it before they are applied. */
export function RangeSheet({ state, today, value, onApply }: RangeSheetProps) {
  const [draft, setDraft] = useState<RangeDraft>(value);
  /** Two of them can stand for the same days. */
  const [quick, setQuick] = useState<string | null>(null);
  const { isOpen } = state;
  useEffect(() => {
    if (isOpen) setDraft(value);
  }, [isOpen, value]);
  const isPrepared = useIdleReady(1200);
  const sheet = { ...closable(state), isPrepared };
  // Only one day was tapped: that is all of it
  const range = { from: draft.from, to: draft.to ?? draft.from };

  return (
    <Sheet
      sheet={sheet}
      title="Choose dates"
      icon={CalendarRange}
      height="80%"
      footer={
        <Button
          label={`Show ${count(daysIn(range), "day")}`}
          icon={Check}
          onPress={() => {
            onApply(range);
            sheet.close();
          }}
        />
      }
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.row}
        contentContainerStyle={styles.choices}
      >
        {quickRanges(today).map(({ label, range: days }) => (
          <Chip
            key={label}
            label={label}
            isOn={label === quick}
            onPress={() => {
              setQuick(label);
              setDraft(days);
            }}
          />
        ))}
      </ScrollView>
      <Card>
        <View className="mb-5 flex-row gap-3">
          <End label="From" day={draft.from} />
          <End label="To" day={draft.to} />
        </View>
        <RangeCalendar
          value={draft}
          onChange={(next) => {
            setQuick(null);
            setDraft(next);
          }}
          first={firstDayOf(today)}
          last={today}
        />
      </Card>
    </Sheet>
  );
}

/** Marked while the calendar waits for it. */
const End = ({ label, day }: { label: string; day: string | null }) => (
  <View
    className={`flex-1 rounded-[24px] border px-4 py-3 ${day ? "border-gray-100 bg-gray-50" : "border-lime-500 bg-lime-50"}`}
  >
    <Text className={MICRO}>{label}</Text>
    <Text className={`mt-0.5 text-[15px] font-bold ${day ? "text-[#1A1A1A]" : "text-lime-700"}`}>
      {day ? longDay(day) : "Tap a day"}
    </Text>
  </View>
);

// From edge to edge of the sheet, whose content keeps away from both
const styles = StyleSheet.create({
  row: { marginHorizontal: -12, flexGrow: 0 },
  choices: { paddingHorizontal: 12, gap: 8 },
});
