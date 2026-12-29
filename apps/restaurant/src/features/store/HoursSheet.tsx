import React, { useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { runOnJS } from "react-native-reanimated";
import { sileo } from "@repo/app-ui";
import { Button, Sheet, type SheetState } from "@repo/app-ui/kit";
import { AnimatePresence, Minus, MotiView, Plus, Pressable, Trash2, haptic, useSwipeConfirmation } from "@repo/ui";
import { tellFailure } from "@/shared/tell";
import { parseSchedule, serializeSchedule, type OpeningDay } from "./schedule";
import { DAY, STEP, dayName, minutesOf, timeAt, withEnd, wholeWeek, withOpen, withShift, withoutShift } from "./week";

const AXIS = 40;
const HEIGHT = 552;
const MARKS = [0, 3, 6, 9, 12, 15, 18, 21, 24];
const COLORS = [
  { back: "#D8EBFD", text: "#1D4ED8" },
  { back: "#DFFFE5", text: "#15803D" },
  { back: "#FFF4DE", text: "#B45309" },
];

interface Chosen {
  day: number;
  shift: number;
}
type End = "open" | "close";

interface HoursSheetProps {
  sheet: SheetState;
  /** As it is stored. */
  schedule?: string;
  isSaving: boolean;
  onSave: (schedule: string) => Promise<unknown>;
  /** What the hours are for, before they are saved and after. */
  question?: string;
  result?: string;
}

/** The week as a timetable: a tap adds an hour, and the ends of the chosen one can be dragged. */
export function HoursSheet({
  sheet,
  schedule,
  isSaving,
  onSave,
  question = "Customers can order during these hours.",
  result = "Customers can see them now.",
}: HoursSheetProps) {
  const { confirm } = useSwipeConfirmation();
  const [first] = useState<OpeningDay[]>(() => {
    const stored = parseSchedule(schedule);
    return wholeWeek(stored.kind === "valid" ? stored.days : []);
  });
  const [days, setDays] = useState(first);
  const [chosen, setChosen] = useState<Chosen | null>(null);
  const isChanged = JSON.stringify(days) !== JSON.stringify(first);

  const change = (at: number, next: OpeningDay) => setDays((all) => all.map((day, i) => (i === at ? next : day)));

  const add = (at: number, y: number) => {
    const day = days[at];
    if (!day) return;
    const minute = Math.min(DAY - 1, Math.max(0, (y / HEIGHT) * DAY));
    const next = withShift(day, minute);
    if (!next) {
      sileo.warning({ title: "No room here", description: "A shift needs at least one free hour." });
      return;
    }
    haptic.selection();
    change(at, next);
    const old = new Set(day.isOpen ? day.shifts.map(({ open }) => open) : []);
    setChosen({ day: at, shift: next.shifts.findIndex(({ open }) => !old.has(open)) });
  };

  const moveEnd = (end: End, minute: number) => {
    const day = chosen && days[chosen.day];
    if (!day) return;
    const next = withEnd(day, chosen.shift, end, minute);
    if (next === day) return;
    haptic.selection();
    change(chosen.day, next);
  };

  const save = async () => {
    try {
      await onSave(serializeSchedule(days));
      sheet.close();
      sileo.success({ title: "Opening hours saved", description: result });
    } catch (error) {
      tellFailure("Could not save the opening hours", error);
    }
  };

  const openDay = chosen ? days[chosen.day] : undefined;
  const shift = chosen ? openDay?.shifts[chosen.shift] : undefined;

  return (
    <Sheet
      sheet={sheet}
      title="Weekly schedule"
      footer={
        <View className="flex-1 gap-3">
          <AnimatePresence>
            {shift && chosen && openDay ? (
              <MotiView
                key="shift"
                from={{ opacity: 0, translateY: 16 }}
                animate={{ opacity: 1, translateY: 0 }}
                exit={{ opacity: 0, translateY: 16 }}
                transition={{ type: "timing", duration: 200 }}
                className="gap-3 rounded-[28px] bg-gray-50 p-4"
              >
                <View className="flex-row items-center justify-between">
                  <Text className="text-[15px] font-bold text-[#1A1A1A]">{dayName(openDay.day)}</Text>
                  <Pressable
                    onPress={() => {
                      change(chosen.day, withoutShift(openDay, chosen.shift));
                      setChosen(null);
                    }}
                    hitSlop={6}
                    accessibilityRole="button"
                    className="h-9 flex-row items-center gap-1.5 rounded-xl bg-red-50 px-3 active:scale-95"
                  >
                    <Trash2 size={14} color="#EF4444" />
                    <Text className="text-xs font-bold text-red-500">Delete shift</Text>
                  </Pressable>
                </View>
                <View className="flex-row gap-3">
                  <Clock label="From" time={shift.open} onStep={(by) => moveEnd("open", minutesOf(shift.open) + by)} />
                  <Clock label="To" time={shift.close} onStep={(by) => moveEnd("close", minutesOf(shift.close) + by)} />
                </View>
              </MotiView>
            ) : null}
          </AnimatePresence>
          <View className="flex-row">
            <Button
              label="Save schedule"
              disabled={!isChanged}
              isLoading={isSaving}
              onPress={() =>
                confirm({
                  title: "Save the opening hours?",
                  description: question,
                  confirmText: "Slide to save",
                  type: "success",
                  onConfirm: save,
                })
              }
            />
          </View>
        </View>
      }
    >
      <Text className="px-2 text-[13px] font-medium text-gray-500">
        Tap a free hour to add a shift, or the name of a day to open and close it.
      </Text>
      <View className="overflow-hidden rounded-3xl border-2 border-gray-200 bg-white">
        <View className="flex-row border-b border-gray-200 bg-gray-50">
          <View style={styles.axis} />
          {days.map((day, i) => (
            <Pressable
              key={day.day}
              onPress={() => {
                haptic.selection();
                change(i, withOpen(day));
                setChosen(null);
              }}
              accessibilityRole="switch"
              accessibilityLabel={dayName(day.day)}
              accessibilityState={{ checked: day.isOpen }}
              className="flex-1 items-center gap-1.5 border-l border-gray-200 py-2.5 active:bg-gray-100"
            >
              <Text className={`text-[11px] font-bold uppercase ${day.isOpen ? "text-[#1A1A1A]" : "text-gray-400"}`}>
                {dayName(day.day).slice(0, 3)}
              </Text>
              <View
                className={`h-3 w-6 justify-center rounded-full px-0.5 ${day.isOpen ? "items-end bg-primary" : "items-start bg-gray-300"}`}
              >
                <View className="h-2 w-2 rounded-full bg-white" />
              </View>
            </Pressable>
          ))}
        </View>
        <View className="flex-row" style={styles.grid}>
          <View style={styles.axis}>
            {MARKS.map((hour) => (
              <Text
                key={hour}
                className="absolute right-1.5 text-[9px] font-bold leading-[12px] text-gray-400"
                style={markAt(hour)}
              >
                {hour}:00
              </Text>
            ))}
          </View>
          {days.map((day, i) => (
            <Pressable
              key={day.day}
              onPress={(e) => add(i, e.nativeEvent.locationY)}
              accessibilityLabel={`Add a shift on ${dayName(day.day)}`}
              className={`flex-1 border-l border-gray-200 ${day.isOpen ? "" : "bg-gray-50"}`}
            >
              {MARKS.slice(1, -1).map((hour) => (
                <View
                  key={hour}
                  pointerEvents="none"
                  className="absolute inset-x-0 h-px bg-gray-100"
                  style={{ top: (hour / 24) * HEIGHT }}
                />
              ))}
              {day.isOpen ? (
                day.shifts.map((one, at) => (
                  <Block
                    key={at}
                    open={one.open}
                    close={one.close}
                    color={COLORS[at % COLORS.length]!}
                    isChosen={chosen?.day === i && chosen.shift === at}
                    onPress={() => setChosen(chosen?.day === i && chosen.shift === at ? null : { day: i, shift: at })}
                    onMove={moveEnd}
                  />
                ))
              ) : (
                <View pointerEvents="none" className="flex-1 items-center justify-center">
                  <Text
                    style={styles.closed}
                    className="font-anton text-2xl font-bold leading-[34px] tracking-widest text-gray-300"
                  >
                    CLOSED
                  </Text>
                </View>
              )}
            </Pressable>
          ))}
        </View>
      </View>
    </Sheet>
  );
}

const markAt = (hour: number) => ({
  top: Math.min(HEIGHT - 14, Math.max(2, (hour / 24) * HEIGHT - 6)),
});

interface BlockProps {
  open: string;
  close: string;
  color: { back: string; text: string };
  isChosen: boolean;
  onPress: () => void;
  onMove: (end: End, minute: number) => void;
}

function Block({ open, close, color, isChosen, onPress, onMove }: BlockProps) {
  const top = (minutesOf(open) / DAY) * HEIGHT;
  const height = ((minutesOf(close) - minutesOf(open)) / DAY) * HEIGHT;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${open} to ${close}`}
      accessibilityState={{ selected: isChosen }}
      className="absolute inset-x-0.5 items-center justify-center rounded-xl border-2"
      style={[
        { top: top + 1, height: height - 2, backgroundColor: color.back, borderColor: color.back },
        isChosen && styles.chosen,
      ]}
    >
      <Text className="text-[9px] font-bold leading-[11px]" style={{ color: isChosen ? "#4D7C0F" : color.text }}>
        {open}
      </Text>
      {height > 30 ? (
        <Text className="text-[9px] font-bold leading-[11px]" style={{ color: isChosen ? "#4D7C0F" : color.text }}>
          {close}
        </Text>
      ) : null}
      {isChosen ? (
        <>
          <Grip end="open" time={open} onMove={onMove} />
          <Grip end="close" time={close} onMove={onMove} />
        </>
      ) : null}
    </Pressable>
  );
}

/** The end of the chosen shift, to drag it earlier or later. */
function Grip({ end, time, onMove }: { end: End; time: string; onMove: (end: End, minute: number) => void }) {
  const from = useRef(0);
  const begin = () => {
    from.current = minutesOf(time);
  };
  const follow = (y: number) => onMove(end, from.current + (y / HEIGHT) * DAY);
  const pan = Gesture.Pan()
    .minDistance(2)
    .hitSlop(8)
    .onStart(() => runOnJS(begin)())
    .onUpdate((e) => runOnJS(follow)(e.translationY));
  return (
    <GestureDetector gesture={pan}>
      <View
        className="absolute inset-x-0 h-5 items-center justify-center"
        style={end === "open" ? styles.top : styles.bottom}
      >
        <View className="h-2 w-6 rounded-full border border-white bg-primary" />
      </View>
    </GestureDetector>
  );
}

function Clock({ label, time, onStep }: { label: string; time: string; onStep: (by: number) => void }) {
  const button = (Icon: typeof Plus, by: number) => (
    <Pressable
      onPress={() => onStep(by)}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${STEP} minutes ${by > 0 ? "later" : "earlier"}`}
      className="h-9 w-9 items-center justify-center rounded-xl bg-gray-100 active:scale-90"
    >
      <Icon size={15} color="#1A1A1A" strokeWidth={2.8} />
    </Pressable>
  );
  return (
    <View className="flex-1 flex-row items-center justify-between rounded-2xl border border-gray-100 bg-white p-1.5">
      {button(Minus, -STEP)}
      <View className="items-center">
        <Text className="text-[9px] font-bold uppercase tracking-widest text-gray-400">{label}</Text>
        <Text className="text-[15px] font-bold text-[#1A1A1A]">{timeAt(minutesOf(time))}</Text>
      </View>
      {button(Plus, STEP)}
    </View>
  );
}

const styles = StyleSheet.create({
  axis: { width: AXIS },
  grid: { height: HEIGHT },
  closed: { width: 120, textAlign: "center", transform: [{ rotate: "-90deg" }] },
  chosen: { backgroundColor: "#FFFFFF", borderColor: "#78C841", zIndex: 5, boxShadow: "0 8px 20px rgba(0,0,0,0.15)" },
  top: { top: -11 },
  bottom: { bottom: -11 },
});
