/** Days are `YYYY-MM-DD` and those of Vietnam, whatever the phone is set to. */
export interface Span {
  from: string;
  to: string;
}
export type PeriodMode = "week" | "month" | "custom";

export type MonthsShown = "six" | "year";

/** By the `id` of a `Measure`. */
export type Amounts = Record<string, number>;

/** One kind of number that a report can show. */
export interface Measure {
  id: string;
  label: string;
  /** A number of things and no money. */
  isCount?: boolean;
}

export interface DayMoney {
  day: string;
  amounts: Amounts;
  orders: number;
}

/** What belongs to a group: an order, or a dish of it. */
export interface MoneyPart {
  id: string;
  name: string;
  amounts: Amounts;
  count: number;
  photo?: string | null;
}

export interface MoneyGroup {
  id: string;
  name: string;
  amount: number;
  count: number;
  photo?: string | null;
}

const DAY = 86_400_000;
const VIETNAM = 7 * 3_600_000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** Weeks next to each other. */
const WEEKS = 4;
/** Months next to each other, unless they are those of this year. */
const MONTHS_SHOWN = 6;
/** How far back a range may begin. */
const REACH = 365;

const timeOf = (day: string) => Date.parse(`${day}T00:00:00Z`);
const dayAt = (time: number) => new Date(time).toISOString().slice(0, 10);

/** The day of a moment. */
export const dayOf = (time: string | number) => dayAt((typeof time === "string" ? Date.parse(time) : time) + VIETNAM);
export const todayInVietnam = () => dayOf(Date.now());
export const addDays = (day: string, amount: number) => dayAt(timeOf(day) + amount * DAY);
export const daysIn = ({ from, to }: Span) => Math.round((timeOf(to) - timeOf(from)) / DAY) + 1;
export const isInside = (day: string, { from, to }: Span) => day >= from && day <= to;
export const firstDayOf = (today: string) => addDays(today, -REACH);

/** It starts on Monday. */
const weekOf = (day: string): Span => {
  const from = addDays(day, -((new Date(timeOf(day)).getUTCDay() + 6) % 7));
  return { from, to: addDays(from, 6) };
};
/** The one that lies so many months after that of `day`. */
export const monthOf = (day: string, after = 0): Span => {
  const at = (months: number) => Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1 + months, 1);
  return { from: dayAt(at(after)), to: dayAt(at(after + 1) - DAY) };
};

const lastOnes = (amount: number, of: (after: number) => Span) =>
  Array.from({ length: amount }, (_, i) => of(i + 1 - amount));

/** What the bars of the chart stand for. A range of one's own is a single one. */
export function spansOf(mode: PeriodMode, range: Span, today: string, months: MonthsShown): Span[] {
  if (mode === "week") return lastOnes(WEEKS, (after) => weekOf(addDays(today, after * 7)));
  if (mode === "month")
    return lastOnes(months === "year" ? Number(today.slice(5, 7)) : MONTHS_SHOWN, (after) => monthOf(today, after));
  return [range];
}

/** Pieces of at most `most` days, for a server that answers no longer question. */
export function piecesOf(range: Span, most: number): Span[] {
  const pieces: Span[] = [];
  for (let from = range.from; from <= range.to; from = addDays(from, most)) {
    const to = addDays(from, most - 1);
    pieces.push({ from, to: to < range.to ? to : range.to });
  }
  return pieces;
}

const short = (day: string) => `${day.slice(8)}/${day.slice(5, 7)}`;
export const longDay = (day: string) => `${short(day)}/${day.slice(0, 4)}`;

/** `22/12`, `14–20/12`, `28/12–03/01`, or `Dec` for a whole month. */
export function shortSpan({ from, to }: Span) {
  if (from === to) return short(from);
  const month = monthOf(from);
  if (month.from === from && month.to === to) return MONTHS[Number(from.slice(5, 7)) - 1]!;
  return from.slice(0, 7) === to.slice(0, 7) ? `${from.slice(8)}–${short(to)}` : `${short(from)}–${short(to)}`;
}

/** `03/11 – 21/11` */
export const datesOf = ({ from, to }: Span) => (from === to ? short(from) : `${short(from)} – ${short(to)}`);

/** What is looked at, in words: `Dec 2026` or `03/11 – 21/11`, with the years where a range began in another one. */
export function spanName(mode: PeriodMode, span: Span, today: string) {
  if (mode === "month") return `${shortSpan(span)} ${span.from.slice(0, 4)}`;
  if (mode === "week" || span.from.slice(0, 4) === today.slice(0, 4)) return datesOf(span);
  return span.from === span.to ? longDay(span.from) : `${longDay(span.from)} – ${longDay(span.to)}`;
}

export const quickRanges = (today: string): { label: string; range: Span }[] => [
  { label: "Last 7 days", range: { from: addDays(today, -6), to: today } },
  { label: "Last 30 days", range: { from: addDays(today, -29), to: today } },
  { label: "This month", range: { from: monthOf(today).from, to: today } },
  { label: "Last month", range: monthOf(today, -1) },
  { label: "Last 3 months", range: { from: monthOf(today, -2).from, to: today } },
  { label: "This year", range: { from: `${today.slice(0, 4)}-01-01`, to: today } },
];

/** What came together of one measure in these days, and how many orders had a part in it. */
export function sumOf(days: DayMoney[], span: Span, measure: string) {
  const sum = { amount: 0, orders: 0 };
  for (const { day, amounts, orders } of days) {
    const amount = amounts[measure] ?? 0;
    if (amount <= 0 || !isInside(day, span)) continue;
    sum.amount += amount;
    sum.orders += orders;
  }
  return sum;
}

/** The same group once, the largest first, without those that have nothing. Those after the first `most` become one. */
export function groupsOf(parts: MoneyPart[], measure: string, most = 8): MoneyGroup[] {
  const byId = new Map<string, MoneyGroup>();
  for (const { id, name, amounts, count, photo } of parts) {
    const amount = amounts[measure] ?? 0;
    if (amount <= 0) continue;
    const group = byId.get(id);
    if (!group) byId.set(id, { id, name, amount, count, photo });
    else {
      group.amount += amount;
      group.count += count;
      group.photo ??= photo;
    }
  }
  const all = [...byId.values()].sort((a, b) => b.amount - a.amount);
  if (all.length <= most + 1) return all;
  const rest = all.slice(most);
  const total = (field: "amount" | "count") => rest.reduce((sum, group) => sum + group[field], 0);
  return [
    ...all.slice(0, most),
    { id: "", name: `${rest.length} others`, amount: total("amount"), count: total("count") },
  ];
}
