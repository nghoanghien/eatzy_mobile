import type { OpeningHours, StaffShift } from "../../services/restaurant-api/ops";
import { weekDays, type OpeningDay } from "../store/schedule";

const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/** In hours. One that ends before it starts goes on after midnight. */
export function lengthOf({ startTime, endTime }: Pick<StaffShift, "startTime" | "endTime">) {
  const minutes = minutesOf(endTime) - minutesOf(startTime);
  return (minutes > 0 ? minutes : minutes + 24 * 60) / 60;
}
export const wageOf = (shift: StaffShift) => lengthOf(shift) * shift.headcount * shift.hourlyWage;

const DAY = 24 * 60;
const timeAt = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** For the editor of the week, which knows no hours past midnight: those go to the next day. */
export function weekFromHours(rows: readonly OpeningHours[]): OpeningDay[] {
  const spans: [from: number, to: number][][] = weekDays.map(() => []);
  for (const { dayOfWeek, openTime, closeTime } of rows) {
    const [open, close] = [minutesOf(openTime), minutesOf(closeTime)];
    if (close > open) spans[dayOfWeek - 1]?.push([open, close]);
    else {
      spans[dayOfWeek - 1]?.push([open, DAY]);
      if (close > 0) spans[dayOfWeek % 7]?.push([0, close]);
    }
  }
  return weekDays.map((day, i) => {
    const merged: [number, number][] = [];
    for (const [from, to] of [...spans[i]!].sort((a, b) => a[0] - b[0])) {
      const last = merged.at(-1);
      if (last && from <= last[1]) last[1] = Math.max(last[1], to);
      else merged.push([from, to]);
    }
    return {
      day,
      isOpen: merged.length > 0,
      shifts: merged.map(([from, to]) => ({ open: timeAt(from), close: timeAt(to) })),
    };
  });
}

/** Midnight is `00:00` on the server, not `24:00`. */
export const hoursFromWeek = (days: readonly OpeningDay[]): OpeningHours[] =>
  days.flatMap(({ day, isOpen, shifts }) => {
    const at = weekDays.findIndex((name) => name === day);
    if (at < 0 || !isOpen) return [];
    return shifts.map(({ open, close }) => ({
      dayOfWeek: at + 1,
      openTime: open,
      closeTime: close === "24:00" ? "00:00" : close,
    }));
  });
