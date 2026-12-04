import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Columns, EmptyState, sileo } from "@repo/app-ui";
import {
  AmountField,
  Button,
  ChoiceField,
  Sheet,
  StepperField,
  count,
  shortVnd,
  vnd,
  type SheetState,
} from "@repo/app-ui/kit";
import { ChevronRight, Minus, MotiView, Plus, Pressable, Users, haptic, useSwipeConfirmation } from "@repo/ui";
import { restaurantApi } from "@/services/restaurant-api";
import { SHIFT_ROLES, type StaffShift } from "@/services/restaurant-api/ops";
import { Row, Tile } from "@/features/reports/ReportKit";
import { tellFailure } from "@/shared/tell";
import { lengthOf, wageOf } from "./kitchen";
import type { StoreOps } from "./useStoreOps";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const ROLES: Record<string, { name: string; back: string; ink: string }> = {
  KITCHEN: { name: "Kitchen", back: "#ECFCCB", ink: "#3F6212" },
  PACKING: { name: "Packing", back: "#DBEAFE", ink: "#1E40AF" },
  CASHIER: { name: "Cashier", back: "#FEF3C7", ink: "#92400E" },
};
const roleOf = (role: string) => ROLES[role] ?? { name: role || "Staff", back: "#F3F4F6", ink: "#4B5563" };

/** A shift with its place in the list that the server keeps as a whole. */
export interface PlacedShift {
  /** -1 for a new one. */
  at: number;
  shift: StaffShift;
}

export const newShift = (dayOfWeek: number): PlacedShift => ({
  at: -1,
  shift: { dayOfWeek, startTime: "08:00", endTime: "15:00", role: "KITCHEN", headcount: 1, hourlyWage: 30000 },
});

interface ShiftsViewProps {
  shifts: StaffShift[];
  day: number;
  onDay: (day: number) => void;
  onOpen: (placed: PlacedShift) => void;
}

export function ShiftsView({ shifts, day, onDay, onOpen }: ShiftsViewProps) {
  const ofDay = (dayOfWeek: number) =>
    shifts
      .map((shift, at) => ({ shift, at }))
      .filter(({ shift }) => shift.dayOfWeek === dayOfWeek)
      .sort((a, b) => a.shift.startTime.localeCompare(b.shift.startTime));
  const rows = ofDay(day);
  const total = (all: StaffShift[]) => all.reduce((sum, shift) => sum + wageOf(shift), 0);
  return (
    <View className="gap-3">
      <Row>
        <Tile look="black" label="Wages a week" value={shortVnd(total(shifts))} note={count(shifts.length, "shift")} />
        <Tile
          label={DAYS[day - 1]!}
          value={shortVnd(total(rows.map(({ shift }) => shift)))}
          note={`${rows.reduce((sum, { shift }) => sum + shift.headcount * lengthOf(shift), 0)} hours of work`}
        />
      </Row>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="-mx-3 grow-0"
        contentContainerClassName="gap-2 px-3 grow"
      >
        {DAYS.map((name, i) => {
          const isOn = i + 1 === day;
          const amount = ofDay(i + 1).length;
          return (
            <Pressable
              key={name}
              onPress={() => {
                haptic.selection();
                onDay(i + 1);
              }}
              accessibilityRole="tab"
              accessibilityLabel={`${name}, ${count(amount, "shift")}`}
              accessibilityState={{ selected: isOn }}
              className={`min-w-[48px] flex-1 items-center gap-1 rounded-[20px] py-3 active:scale-95 ${isOn ? "bg-[#1A1A1A]" : "bg-white"}`}
            >
              <Text className={`text-[13px] font-bold ${isOn ? "text-white" : "text-gray-600"}`}>
                {name.slice(0, 3)}
              </Text>
              <View
                className={`h-1.5 w-1.5 rounded-full ${amount === 0 ? "bg-transparent" : isOn ? "bg-lime-400" : "bg-lime-500"}`}
              />
            </Pressable>
          );
        })}
      </ScrollView>
      <MotiView
        key={day}
        from={{ opacity: 0, translateY: 12 }}
        animate={{ opacity: 1, translateY: 0 }}
        transition={{ type: "timing", duration: 240 }}
        className="gap-3"
      >
        {rows.length === 0 ? (
          <EmptyState
            className="py-10"
            icon={Users}
            title={`Nobody works on ${DAYS[day - 1]}`}
            description="With the shifts the advisor sees which hours cost more than they bring."
            buttonText="Add shift"
            onButtonPress={() => onOpen(newShift(day))}
          />
        ) : (
          <Columns>
            {rows.map((placed) => (
              <ShiftCard key={placed.at} placed={placed} onOpen={onOpen} />
            ))}
          </Columns>
        )}
      </MotiView>
    </View>
  );
}

function ShiftCard({ placed, onOpen }: { placed: PlacedShift; onOpen: (placed: PlacedShift) => void }) {
  const { shift } = placed;
  const role = roleOf(shift.role);
  const start = (Number(shift.startTime.slice(0, 2)) * 60 + Number(shift.startTime.slice(3, 5))) / (24 * 60);
  const length = Math.min(1 - start, lengthOf(shift) / 24);
  return (
    <Pressable
      onPress={() => onOpen(placed)}
      accessibilityRole="button"
      accessibilityLabel={`${role.name}, ${shift.startTime} to ${shift.endTime}, ${shift.headcount} people`}
      className="gap-3.5 rounded-[32px] border border-gray-100/60 bg-white p-5 active:scale-[0.98]"
      style={styles.card}
    >
      <View className="flex-row items-center gap-3">
        <View
          className="h-11 min-w-[44px] items-center justify-center rounded-[18px] px-2"
          style={{ backgroundColor: role.back }}
        >
          <Text className="text-base font-bold" style={{ color: role.ink }}>
            {shift.headcount}
          </Text>
        </View>
        <View className="flex-1">
          <Text className="text-base font-bold tracking-tight text-[#1A1A1A]">{role.name}</Text>
          <Text className="mt-0.5 text-[13px] font-medium text-gray-500">{vnd(shift.hourlyWage)} an hour each</Text>
        </View>
        <Text className="text-sm font-bold text-[#1A1A1A]">{shortVnd(wageOf(shift))}</Text>
        <ChevronRight size={16} color="#9CA3AF" />
      </View>
      <View className="gap-1.5">
        <View className="h-2 overflow-hidden rounded-full bg-gray-100">
          <View
            className="absolute h-2 rounded-full"
            style={{ left: `${start * 100}%`, width: `${length * 100}%`, backgroundColor: role.ink }}
          />
        </View>
        <Text className="text-xs font-semibold text-gray-500">
          {shift.startTime} – {shift.endTime}
          {shift.endTime <= shift.startTime ? " the next day" : ""}
        </Text>
      </View>
    </Pressable>
  );
}

interface ShiftSheetProps {
  sheet: SheetState;
  placed: PlacedShift;
  ops: StoreOps;
}

const STEP = 30;
const DAY = 24 * 60;

export function ShiftSheet({ sheet, placed, ops }: ShiftSheetProps) {
  const { confirm } = useSwipeConfirmation();
  const isNew = placed.at < 0;
  const [shift, setShift] = useState(placed.shift);
  const [days, setDays] = useState<number[]>([placed.shift.dayOfWeek]);
  const [isSaving, setIsSaving] = useState(false);
  const set = (patch: Partial<StaffShift>) => setShift((now) => ({ ...now, ...patch }));
  const move = (field: "startTime" | "endTime", by: number) => {
    const [hours = 0, minutes = 0] = shift[field].split(":").map(Number);
    const next = (hours * 60 + minutes + by + DAY) % DAY;
    haptic.selection();
    set({ [field]: `${String(Math.floor(next / 60)).padStart(2, "0")}:${String(next % 60).padStart(2, "0")}` });
  };
  const isSame = shift.startTime === shift.endTime;

  const write = async (next: StaffShift[], title: string) => {
    setIsSaving(true);
    try {
      await ops.write(() => restaurantApi.ops.saveShifts(next), ["shifts"]);
      sheet.close();
      sileo.success({ title, description: `${roleOf(shift.role).name}, ${shift.startTime} – ${shift.endTime}` });
    } catch (error) {
      tellFailure("Could not save the shifts", error);
    } finally {
      setIsSaving(false);
    }
  };
  const others = ops.shifts.filter((_, at) => at !== placed.at);

  return (
    <Sheet
      sheet={sheet}
      title={isNew ? "New shift" : "Edit shift"}
      height="86%"
      isForm
      footer={
        <>
          {isNew ? null : (
            <Button
              look="danger"
              label="Delete"
              isWide={false}
              disabled={isSaving}
              onPress={() =>
                confirm({
                  title: "Delete this shift?",
                  description: `${roleOf(shift.role).name} on ${DAYS[placed.shift.dayOfWeek - 1]}, ${placed.shift.startTime} – ${placed.shift.endTime}.`,
                  confirmText: "Slide to delete",
                  type: "danger",
                  onConfirm: () => write(others, "Shift deleted"),
                })
              }
            />
          )}
          <Button
            label={isNew ? "Add" : "Save changes"}
            isLoading={isSaving}
            disabled={isSame || days.length === 0}
            onPress={() =>
              void write(
                [...others, ...days.map((dayOfWeek) => ({ ...shift, dayOfWeek }))],
                isNew ? "Shift added" : "Shift saved",
              )
            }
          />
        </>
      }
    >
      <View className="gap-3.5 px-1">
        <View className="flex-row gap-3">
          <Clock label="From" time={shift.startTime} onMove={(by) => move("startTime", by)} />
          <Clock label="To" time={shift.endTime} onMove={(by) => move("endTime", by)} />
        </View>
        {isSame ? (
          <Text className="px-1 text-xs font-medium text-red-600">A shift cannot end when it starts.</Text>
        ) : (
          <Text className="px-1 text-[13px] font-medium text-gray-500">
            {count(lengthOf(shift), "hour")}, {vnd(wageOf(shift))} a day
          </Text>
        )}
        <ChoiceField
          label="Works in"
          options={SHIFT_ROLES.map((role) => ({ value: role as string, label: roleOf(role).name }))}
          value={shift.role}
          onChange={(role) => set({ role })}
        />
        <StepperField
          label="How many people"
          value={shift.headcount}
          onChange={(headcount) => set({ headcount })}
          min={1}
          max={50}
        />
        <AmountField label="Wage an hour" value={shift.hourlyWage} onChange={(hourlyWage) => set({ hourlyWage })} />
        <View className="gap-1.5">
          <Text className="ml-1 text-[11px] font-bold uppercase text-gray-400">{isNew ? "On" : "Also on"}</Text>
          <View className="flex-row gap-1.5">
            {DAYS.map((name, i) => {
              const day = i + 1;
              const isOn = days.includes(day);
              return (
                <Pressable
                  key={name}
                  onPress={() => setDays((all) => (isOn ? all.filter((one) => one !== day) : [...all, day]))}
                  accessibilityRole="checkbox"
                  accessibilityLabel={name}
                  accessibilityState={{ checked: isOn }}
                  className={`h-11 flex-1 items-center justify-center rounded-2xl active:scale-95 ${isOn ? "bg-[#1A1A1A]" : "bg-gray-100"}`}
                >
                  <Text className={`text-xs font-bold ${isOn ? "text-white" : "text-gray-500"}`}>
                    {name.slice(0, 2)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Sheet>
  );
}

function Clock({ label, time, onMove }: { label: string; time: string; onMove: (by: number) => void }) {
  const button = (Icon: typeof Plus, by: number) => (
    <Pressable
      onPress={() => onMove(by)}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${STEP} minutes ${by > 0 ? "later" : "earlier"}`}
      className="h-10 w-10 items-center justify-center rounded-full bg-gray-100 active:scale-90"
    >
      <Icon size={16} color="#1A1A1A" strokeWidth={2.8} />
    </Pressable>
  );
  return (
    <View className="flex-1 flex-row items-center justify-between rounded-[28px] border border-gray-200 bg-white p-2">
      {button(Minus, -STEP)}
      <View className="items-center">
        <Text className="text-[11px] font-semibold text-gray-500">{label}</Text>
        <Text className="text-base font-bold text-[#1A1A1A]">{time}</Text>
      </View>
      {button(Plus, STEP)}
    </View>
  );
}

const styles = StyleSheet.create({ card: { boxShadow: "0 4px 25px rgba(0,0,0,0.03)" } });
