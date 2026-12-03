import React, { useState } from "react";
import { Text, View } from "react-native";
import { FadeUp, sileo } from "@repo/app-ui";
import { Button, DateField, Sheet, TextField, dateOf, type SheetState } from "@repo/app-ui/kit";
import { CalendarOff, Clock, DottedText, Edit2, Pressable, Trash2, useSwipeConfirmation } from "@repo/ui";
import { useRestaurantIdentity } from "@/features/auth/hooks/useRestaurantIdentity";
import { Heading, Surface } from "@/features/advisor/AdvisorParts";
import { parseSchedule } from "@/features/store/schedule";
import { dayName, wholeWeek } from "@/features/store/week";
import { restaurantApi } from "@/services/restaurant-api";
import type { Closure } from "@/services/restaurant-api/ops";
import { tellFailure, tellIncomplete } from "@/shared/tell";
import { hoursFromWeek, weekFromHours } from "./kitchen";
import type { StoreOps } from "./useStoreOps";

const pad = (n: number) => String(n).padStart(2, "0");
const today = () => {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const weekdayOf = (date: string) => {
  const [year = 0, month = 1, day = 1] = date.split("-").map(Number);
  return DAYS[new Date(year, month - 1, day).getDay()];
};

interface OpeningViewProps {
  ops: StoreOps;
  onEdit: () => void;
  onAddClosure: () => void;
}

/** The hours the advisor plans with. Customers see the ones of the store page. */
export function OpeningView({ ops, onEdit, onAddClosure }: OpeningViewProps) {
  const { confirm } = useSwipeConfirmation();
  const { restaurant } = useRestaurantIdentity();
  const week = weekFromHours(ops.hours ?? []);
  const stored = parseSchedule(restaurant?.schedule);
  const storeRows = stored.kind === "valid" ? hoursFromWeek(wholeWeek(stored.days)) : [];
  const isOther = storeRows.length > 0 && JSON.stringify(storeRows) !== JSON.stringify(hoursFromWeek(week));
  const closures = ops.closures
    .filter(({ closureDate }) => closureDate >= today())
    .sort((a, b) => a.closureDate.localeCompare(b.closureDate));

  const copyHours = () =>
    confirm({
      title: "Use the hours of the store page?",
      description: "They take the place of the hours below.",
      confirmText: "Slide to use them",
      type: "success",
      onConfirm: async () => {
        try {
          await ops.write(() => restaurantApi.ops.saveOpeningHours(storeRows), ["hours"]);
          sileo.success({ title: "Opening hours saved", description: "The same as on your store page." });
        } catch (error) {
          tellFailure("Could not save the opening hours", error);
        }
      },
    });

  const remove = (closure: Closure) =>
    confirm({
      title: "Open on this day after all?",
      description: `${weekdayOf(closure.closureDate)}, ${dateOf(closure.closureDate)} is no longer a day off.`,
      confirmText: "Slide to remove",
      type: "danger",
      onConfirm: async () => {
        try {
          await ops.write(() => restaurantApi.ops.removeClosure(closure.id), ["closures"]);
          sileo.success({ title: "Day off removed", description: dateOf(closure.closureDate) });
        } catch (error) {
          tellFailure("Could not remove the day off", error);
        }
      },
    });

  return (
    <View className="gap-3">
      <FadeUp>
        <View className="gap-1.5 rounded-[32px] bg-gray-200/60 p-3">
          <View className="flex-row items-center gap-3 px-1 pb-1.5 pt-1">
            <View className="h-10 w-10 items-center justify-center rounded-full bg-[#1A1A1A]">
              <Clock size={18} color="#FFFFFF" />
            </View>
            <Text className="flex-1 text-lg font-bold tracking-tight text-[#1A1A1A]">Hours for planning</Text>
            <Pressable
              onPress={onEdit}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Edit the hours"
              className="h-10 w-10 items-center justify-center rounded-full bg-white active:scale-90"
            >
              <Edit2 size={16} color="#1A1A1A" />
            </Pressable>
          </View>
          <View className="rounded-[24px] bg-white px-4 py-1.5">
            {week.map((day) => (
              <View key={day.day} className="min-h-[44px] flex-row items-center gap-3 py-2">
                <Text className="text-[13px] font-bold text-[#1A1A1A]">{dayName(day.day)}</Text>
                <View className="h-px flex-1 border-t border-dotted border-gray-300" />
                {day.isOpen ? (
                  <View className="items-end">
                    {day.shifts.map(({ open, close }) => (
                      <Text key={open} className="text-[13px] font-semibold leading-5 text-gray-600">
                        {open} – {close}
                      </Text>
                    ))}
                  </View>
                ) : (
                  <Text className="text-[13px] font-semibold text-gray-400">Closed</Text>
                )}
              </View>
            ))}
          </View>
          <View className="gap-2 px-2 pb-1.5 pt-2">
            <Text className="text-xs font-medium leading-[18px] text-gray-500">
              The advisor works with these. Customers see the hours of your store page.
            </Text>
            {isOther ? (
              <Pressable
                onPress={copyHours}
                hitSlop={8}
                accessibilityRole="button"
                className="self-start active:opacity-60"
              >
                <DottedText className="text-[13px] font-bold text-lime-700" dotsClassName="border-lime-600">
                  Use the hours of the store page
                </DottedText>
              </Pressable>
            ) : null}
          </View>
        </View>
      </FadeUp>
      <FadeUp delay={80}>
        <View className="gap-3">
          <Heading title="Days off" />
          {closures.length > 0 ? (
            <Surface className="py-2">
              {closures.map((closure, i) => (
                <View
                  key={closure.id}
                  className={`flex-row items-center gap-3 py-3 ${i > 0 ? "border-t border-gray-100" : ""}`}
                >
                  <View className="h-12 w-12 items-center justify-center rounded-[18px] bg-gray-100">
                    <Text className="text-base font-bold leading-5 text-[#1A1A1A]">
                      {Number(closure.closureDate.slice(8))}
                    </Text>
                    <Text className="text-[11px] font-semibold leading-[14px] text-gray-500">
                      {MONTHS[Number(closure.closureDate.slice(5, 7)) - 1]}
                    </Text>
                  </View>
                  <View className="flex-1">
                    <Text className="text-[15px] font-bold tracking-tight text-[#1A1A1A]">
                      {weekdayOf(closure.closureDate)}
                    </Text>
                    {closure.reason ? (
                      <Text numberOfLines={1} className="mt-0.5 text-[13px] font-medium text-gray-500">
                        {closure.reason}
                      </Text>
                    ) : null}
                  </View>
                  <Pressable
                    onPress={() => remove(closure)}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${dateOf(closure.closureDate)}`}
                    className="h-10 w-10 items-center justify-center rounded-2xl bg-gray-100 active:scale-90"
                  >
                    <Trash2 size={16} color="#6B7280" />
                  </Pressable>
                </View>
              ))}
            </Surface>
          ) : (
            <Surface className="flex-row items-center gap-3">
              <CalendarOff size={20} color="#9CA3AF" />
              <Text className="flex-1 text-[13px] font-medium text-gray-500">No day off is planned.</Text>
            </Surface>
          )}
          <Text className="px-3 text-xs font-medium leading-[18px] text-gray-500">
            A day off is only a note for your planning. Close the store yourself when it comes.
          </Text>
          <View className="flex-row">
            <Button look="plain" label="Add a day off" icon={CalendarOff} onPress={onAddClosure} />
          </View>
        </View>
      </FadeUp>
    </View>
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function ClosureSheet({ sheet, ops }: { sheet: SheetState; ops: StoreOps }) {
  const [date, setDate] = useState("");
  const [reason, setReason] = useState("");
  const [isChecked, setIsChecked] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  // The server would take the same day twice
  const wrong = !date
    ? "Choose a day."
    : date < today()
      ? "This day is over."
      : ops.closures.some(({ closureDate }) => closureDate === date)
        ? "This is a day off already."
        : undefined;

  const save = async () => {
    if (wrong) {
      setIsChecked(true);
      tellIncomplete(wrong);
      return;
    }
    setIsSaving(true);
    try {
      await ops.write(() => restaurantApi.ops.addClosure({ closureDate: date, reason }), ["closures"]);
      sheet.close();
      sileo.success({ title: "Day off added", description: `${weekdayOf(date)}, ${dateOf(date)}` });
    } catch (error) {
      tellFailure("Could not add the day off", error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Sheet
      sheet={sheet}
      title="New day off"
      height="70%"
      isForm
      footer={<Button label="Add" isLoading={isSaving} onPress={() => void save()} />}
    >
      <View className="gap-3.5 px-1">
        <DateField
          label="Day"
          isRequired
          value={date}
          onChange={setDate}
          yearsAhead={1}
          error={isChecked || (date && wrong) ? wrong : undefined}
        />
        <TextField label="Reason" value={reason} onChangeText={setReason} placeholder="New Year" maxLength={200} />
      </View>
    </Sheet>
  );
}
