import { schema, strict, list, text, bool, fail } from "./schema";
export const weekDays = [
  "Thứ 2",
  "Thứ 3",
  "Thứ 4",
  "Thứ 5",
  "Thứ 6",
  "Thứ 7",
  "Chủ Nhật",
] as const;
export type OpeningDay = {
  day: string;
  isOpen: boolean;
  shifts: { open: string; close: string }[];
};
const minutes = (value: string) =>
  Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
export const scheduleSchema = schema<OpeningDay[]>((input) => {
  const seen = new Set<string>();
  return list(input).map((input) => {
    const row = strict(input, ["day", "isOpen", "shifts"]),
      day = text(row.day).trim(),
      isOpen = bool(row.isOpen);
    if (!day || seen.has(day)) fail("Day names must be present and unique.");
    seen.add(day);
    const shifts = list(row.shifts).map((input) => {
      const row = strict(input, ["open", "close"]),
        open = text(row.open),
        close = text(row.close);
      if (
        !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(open) ||
        !/^(?:(?:[01]\d|2[0-3]):[0-5]\d|24:00)$/.test(close) ||
        minutes(open) >= minutes(close)
      )
        fail("Invalid same-day shift.");
      return { open, close };
    });
    if (isOpen && !shifts.length) fail("Open days need a shift.");
    shifts.forEach((shift, index) => {
      if (
        shifts.some(
          (other, slot) =>
            slot < index &&
            minutes(shift.open) < minutes(other.close) &&
            minutes(other.open) < minutes(shift.close),
        )
      )
        fail("Shifts overlap.");
    });
    return { day, isOpen, shifts };
  });
});
export function parseSchedule(
  raw: string | null | undefined,
):
  | { kind: "missing" }
  | { kind: "invalid"; raw: string }
  | { kind: "valid"; days: OpeningDay[] } {
  if (raw === undefined || raw === null || raw === "")
    return { kind: "missing" };
  try {
    const parsed = scheduleSchema.safeParse(JSON.parse(raw));
    return parsed.success
      ? { kind: "valid", days: parsed.data }
      : { kind: "invalid", raw };
  } catch {
    return { kind: "invalid", raw };
  }
}
export function serializeSchedule(days: OpeningDay[]): string {
  return JSON.stringify(scheduleSchema.parse(days));
}
export const closedWeek = (): OpeningDay[] =>
  weekDays.map((day) => ({ day, isOpen: false, shifts: [] }));
