import { z } from "@repo/lib/zod";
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
const time = z
  .string()
  .regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, "Giờ phải theo HH:mm.");
const end = z
  .string()
  .regex(
    /^(?:(?:[01]\d|2[0-3]):[0-5]\d|24:00)$/,
    "Giờ kết thúc phải theo HH:mm, tối đa 24:00.",
  );
const minutes = (value: string) =>
  Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
export const scheduleSchema = z
  .array(
    z
      .object({
        day: z.string().trim().min(1),
        isOpen: z.boolean(),
        shifts: z.array(z.object({ open: time, close: end }).strict()),
      })
      .strict(),
  )
  .superRefine((days, ctx) => {
    const seen = new Set<string>();
    days.forEach((day, index) => {
      if (seen.has(day.day))
        ctx.addIssue({
          code: "custom",
          path: [index, "day"],
          message: "Ngày bị trùng.",
        });
      seen.add(day.day);
      if (day.isOpen && !day.shifts.length)
        ctx.addIssue({
          code: "custom",
          path: [index, "shifts"],
          message: "Ngày mở cửa cần ít nhất một ca.",
        });
      day.shifts.forEach((shift, slot) => {
        if (minutes(shift.open) >= minutes(shift.close))
          ctx.addIssue({
            code: "custom",
            path: [index, "shifts", slot],
            message: "Giờ đóng phải sau giờ mở trong cùng ngày.",
          });
        if (
          day.shifts.some(
            (other, otherIndex) =>
              otherIndex < slot &&
              minutes(shift.open) < minutes(other.close) &&
              minutes(other.open) < minutes(shift.close),
          )
        )
          ctx.addIssue({
            code: "custom",
            path: [index, "shifts", slot],
            message: "Các ca không được chồng nhau.",
          });
      });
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
