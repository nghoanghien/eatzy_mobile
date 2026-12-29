import { thousands } from "@repo/app-ui/kit";

export const UNITS = [
  { value: "g", label: "Gram" },
  { value: "ml", label: "Millilitre" },
  { value: "cái", label: "Piece" },
] as const;

const LARGE: Record<string, string> = { g: "kg", ml: "l" };

/** The large unit is easier to read, and the one things are bought in. */
export function quantity(amount: number, unit: string) {
  const large = LARGE[unit];
  if (large && Math.abs(amount) >= 1000) return `${Number((amount / 1000).toFixed(1))} ${large}`;
  const rounded = Math.abs(amount) < 10 ? Number(amount.toFixed(1)) : Math.round(amount);
  return `${Number.isInteger(rounded) ? thousands(rounded) : rounded} ${unit === "cái" ? "pcs" : unit}`;
}

/** `135.000đ / kg`: nobody knows the price of a gram. */
export function unitPrice(cost: number, unit: string) {
  const large = LARGE[unit];
  return `${thousands(large ? cost * 1000 : cost)}đ / ${large ?? "piece"}`;
}
