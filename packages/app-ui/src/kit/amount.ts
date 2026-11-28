/** What the keypad for money does with an amount. */
export const TOP_UP_MAX = 99_999_999;
export const LEAST = 10_000;

/** What typing a key makes of an amount; `null` when that is more than allowed. */
export function typeKey(amount: number, key: string, most: number): number | null {
  if (key === "delete") return Math.floor(amount / 10);
  const next = Number(`${amount}${key}`);
  return next > most ? null : next;
}

/** Three amounts to choose from: what was typed with more and more zeros behind it, the first one from the least on. */
export function suggest(amount: number, most: number, least = LEAST): number[] {
  if (amount === 0) return [50_000, 100_000, 500_000].filter((value) => value <= most);
  let first = amount;
  while (first < least) first *= 10;
  return [first, first * 10, first * 100].filter((value) => value > amount && value <= most);
}
