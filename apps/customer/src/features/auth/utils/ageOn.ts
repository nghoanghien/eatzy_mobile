/** Whole years between a birthday (`YYYY-MM-DD`) and a day. */
export function ageOn(day: Date, birthday: string): number {
  const [year = 0, month = 1, date = 1] = birthday.split("-").map(Number);
  const isBefore = day.getMonth() + 1 < month || (day.getMonth() + 1 === month && day.getDate() < date);
  return day.getFullYear() - year - (isBefore ? 1 : 0);
}
