import { RestaurantApiError } from "./errors";
const fail = (message: string): never => {
  throw new RestaurantApiError(message, 400);
};
export function vietnamDay(value: string, end = false): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return fail("Ngày phải theo định dạng YYYY-MM-DD.");
  const year = Number(match[1]),
    month = Number(match[2]),
    day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    year < 1900 ||
    year > 9998 ||
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  )
    return fail("Ngày không tồn tại.");
  return new Date(
    check.getTime() - 7 * 3600000 + (end ? 86400000 - 1 : 0),
  ).toISOString();
}
