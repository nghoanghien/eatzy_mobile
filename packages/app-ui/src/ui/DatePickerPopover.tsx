import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { ChevronLeft, ChevronRight, MotiView, Overlay, Pressable } from "@repo/ui";

const WORDS = {
  en: {
    months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    days: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
  },
  vi: {
    months: Array.from({ length: 12 }, (_, i) => `Tháng ${i + 1}`),
    days: ["T2", "T3", "T4", "T5", "T6", "T7", "CN"],
  },
};
const GAP = 8;
const PRIMARY_SHADOW = { boxShadow: "0 10px 15px -3px rgba(120,200,65,0.3)" } as const;

export interface Anchor {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** `YYYY-MM-DD` as year / month (0-11) / day, without time zone shifts. */
export function parseDate(value?: string | null) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? "");
  return m ? { year: Number(m[1]), month: Number(m[2]) - 1, day: Number(m[3]) } : null;
}

const pad = (n: number) => String(n).padStart(2, "0");

interface DatePickerPopoverProps {
  /** Field the calendar hangs on; `null` keeps it closed. */
  anchor: Anchor | null;
  value: string;
  onChange: (value: string) => void;
  onClose: () => void;
  language?: keyof typeof WORDS;
  /** Years after this one in the list: none for a date of birth. */
  yearsAhead?: number;
}

/** Calendar card opening above or below a field, with month and year lists (web `PremiumDatePicker`). */
export function DatePickerPopover({ anchor, ...rest }: DatePickerPopoverProps) {
  return (
    <Overlay visible={!!anchor} onRequestClose={rest.onClose}>
      {anchor ? <Popover anchor={anchor} {...rest} /> : null}
    </Overlay>
  );
}

function Popover({
  anchor,
  value,
  onChange,
  onClose,
  language = "en",
  yearsAhead = 0,
}: Omit<DatePickerPopoverProps, "anchor"> & { anchor: Anchor }) {
  const { months, days } = WORDS[language];
  const selected = parseDate(value);
  const today = new Date();
  const [view, setView] = useState<"calendar" | "month" | "year">("calendar");
  const [shown, setShown] = useState({
    year: selected?.year ?? today.getFullYear(),
    month: selected?.month ?? today.getMonth(),
  });
  const isAbove = anchor.y > 380;

  const moveMonth = (step: number) => {
    const d = new Date(shown.year, shown.month + step, 1);
    setShown({ year: d.getFullYear(), month: d.getMonth() });
  };

  const daysInMonth = new Date(shown.year, shown.month + 1, 0).getDate();
  // The week starts on Monday
  const blanks = (new Date(shown.year, shown.month, 1).getDay() + 6) % 7;
  const cells = [...Array<null>(blanks).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];

  const frame = isAbove ? { top: 0, height: anchor.y - GAP } : { top: anchor.y + anchor.height + GAP, bottom: 0 };

  return (
    <View className="flex-1">
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      <View
        pointerEvents="box-none"
        style={[{ position: "absolute", left: anchor.x, width: anchor.width }, frame]}
        className={isAbove ? "justify-end" : "justify-start"}
      >
        <MotiView
          from={{ translateY: isAbove ? -10 : 10, scale: 0.98 }}
          animate={{ translateY: 0, scale: 1 }}
          transition={{ type: "timing", duration: 200 }}
          className="bg-white rounded-[28px] border border-gray-100"
          style={{ boxShadow: "0 25px 50px -12px rgba(0,0,0,0.18)" }}
        >
          {view === "calendar" && (
            <View className="p-4">
              <View className="flex-row items-center justify-between mb-4">
                <Pressable onPress={() => moveMonth(-1)} hitSlop={8} className="p-1.5 rounded-xl active:bg-gray-100">
                  <ChevronLeft size={16} color="#9CA3AF" />
                </Pressable>
                <View className="flex-row gap-2">
                  <Pressable onPress={() => setView("month")} hitSlop={6} className="px-1 active:opacity-60">
                    <Text className="text-sm font-bold font-anton text-gray-900 tracking-wide">
                      {months[shown.month]}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setView("year")}
                    hitSlop={6}
                    className="pr-1 pl-2 border-l border-gray-100 active:opacity-60"
                  >
                    <Text className="text-sm font-bold font-anton text-gray-900 tracking-wide">{shown.year}</Text>
                  </Pressable>
                </View>
                <Pressable onPress={() => moveMonth(1)} hitSlop={8} className="p-1.5 rounded-xl active:bg-gray-100">
                  <ChevronRight size={16} color="#9CA3AF" />
                </Pressable>
              </View>

              <View className="flex-row mb-2">
                {days.map((d) => (
                  <Text key={d} className="flex-1 text-center text-[10px] font-bold text-gray-400 py-1 uppercase">
                    {d}
                  </Text>
                ))}
              </View>
              <View className="flex-row flex-wrap">
                {cells.map((day, i) => {
                  if (day === null) return <View key={`b${i}`} style={styles.day} />;
                  const isSelected =
                    selected?.day === day && selected.month === shown.month && selected.year === shown.year;
                  const isToday =
                    today.getDate() === day && today.getMonth() === shown.month && today.getFullYear() === shown.year;
                  return (
                    <View key={day} style={styles.day}>
                      <Pressable
                        onPress={() => {
                          onChange(`${shown.year}-${pad(shown.month + 1)}-${pad(day)}`);
                          onClose();
                        }}
                        className={`flex-1 rounded-3xl items-center justify-center active:bg-primary/10 ${
                          isSelected ? "bg-primary" : isToday ? "border border-primary/20" : ""
                        }`}
                        style={isSelected ? PRIMARY_SHADOW : undefined}
                      >
                        <Text
                          className={`text-xs font-bold ${isSelected ? "text-white" : isToday ? "text-primary" : "text-gray-600"}`}
                        >
                          {day}
                        </Text>
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {view === "month" && (
            <View className="p-4 h-[280px] flex-row flex-wrap content-between">
              {months.map((m, i) => (
                <Choice
                  key={m}
                  label={m}
                  isOn={i === shown.month}
                  height={56}
                  onPress={() => {
                    setShown((s) => ({ ...s, month: i }));
                    setView("calendar");
                  }}
                />
              ))}
            </View>
          )}

          {view === "year" && (
            <ScrollView className="h-[280px]" contentContainerStyle={styles.years} showsVerticalScrollIndicator={false}>
              {Array.from({ length: 100 + yearsAhead }, (_, i) => today.getFullYear() + yearsAhead - i).map((y) => (
                <Choice
                  key={y}
                  label={String(y)}
                  isOn={y === shown.year}
                  height={44}
                  onPress={() => {
                    setShown((s) => ({ ...s, year: y }));
                    setView("calendar");
                  }}
                />
              ))}
            </ScrollView>
          )}
        </MotiView>
      </View>
    </View>
  );
}

function Choice({
  label,
  isOn,
  height,
  onPress,
}: {
  label: string;
  isOn: boolean;
  height: number;
  onPress: () => void;
}) {
  return (
    <View style={{ width: "33.33%", height: height + 8, padding: 4 }}>
      <Pressable
        onPress={onPress}
        className={`flex-1 rounded-2xl items-center justify-center ${isOn ? "bg-primary" : "active:bg-gray-50"}`}
        style={isOn ? PRIMARY_SHADOW : undefined}
      >
        <Text className={`text-sm font-bold ${isOn ? "text-white" : "text-gray-600"}`}>{label}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  day: { width: "14.28%", aspectRatio: 1, padding: 2 },
  years: { flexDirection: "row", flexWrap: "wrap", padding: 12 },
});
