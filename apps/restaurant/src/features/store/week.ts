import { closedWeek, weekDays, type OpeningDay } from "./schedule";

/** The names in the stored hours are Vietnamese, for the other apps read them. */
const ENGLISH = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export const dayName = (day: string) => ENGLISH[weekDays.findIndex((name) => name === day)] ?? day;

/** All seven days: one that was never stored is a closed one. */
export const wholeWeek = (stored: readonly OpeningDay[]): OpeningDay[] =>
  closedWeek().map((day) => stored.find((other) => other.day === day.day) ?? day);

export const DAY = 24 * 60;
export const SHORTEST = 60;
/** The finger and the buttons move in steps of a quarter of an hour. */
export const STEP = 15;

type Shift = OpeningDay["shifts"][number];

export const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
export const timeAt = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

const inOrder = (shifts: Shift[]) => [...shifts].sort((a, b) => a.open.localeCompare(b.open));

/** An hour around `at`, squeezed between its neighbours. Nothing when there is no hour left. */
export function withShift(day: OpeningDay, at: number): OpeningDay | null {
  const shifts = day.isOpen ? day.shifts : [];
  let from = 0;
  let to = DAY;
  for (const shift of shifts) {
    const open = minutesOf(shift.open);
    const close = minutesOf(shift.close);
    if (close <= at) from = Math.max(from, close);
    else if (open > at) to = Math.min(to, open);
    else return null;
  }
  if (to - from < SHORTEST) return null;
  const open = Math.min(Math.max(from, Math.floor(at / 60) * 60), to - SHORTEST);
  return { ...day, isOpen: true, shifts: inOrder([...shifts, { open: timeAt(open), close: timeAt(open + SHORTEST) }]) };
}

/** Moves one end of a shift as far as its neighbours and its shortest length let it. */
export function withEnd(day: OpeningDay, index: number, end: keyof Shift, at: number): OpeningDay {
  const shift = day.shifts[index];
  if (!shift) return day;
  const open = minutesOf(shift.open);
  const close = minutesOf(shift.close);
  const before = day.shifts.filter((_, i) => i !== index).map((other) => minutesOf(other.close));
  const after = day.shifts.filter((_, i) => i !== index).map((other) => minutesOf(other.open));
  const low = end === "open" ? Math.max(0, ...before.filter((time) => time <= open)) : open + SHORTEST;
  const high = end === "open" ? close - SHORTEST : Math.min(DAY, ...after.filter((time) => time >= close));
  const next = timeAt(Math.min(high, Math.max(low, Math.round(at / STEP) * STEP)));
  if (next === shift[end]) return day;
  return { ...day, shifts: day.shifts.map((other, i) => (i === index ? { ...other, [end]: next } : other)) };
}

/** A day without hours is a closed one. */
export function withoutShift(day: OpeningDay, index: number): OpeningDay {
  const shifts = day.shifts.filter((_, i) => i !== index);
  return { ...day, isOpen: shifts.length > 0, shifts };
}

export const withOpen = (day: OpeningDay): OpeningDay =>
  day.isOpen
    ? { ...day, isOpen: false }
    : { ...day, isOpen: true, shifts: day.shifts.length > 0 ? day.shifts : [{ open: "08:00", close: "22:00" }] };
