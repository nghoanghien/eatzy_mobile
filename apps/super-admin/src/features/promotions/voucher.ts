import { DiscountType, type Voucher } from "@repo/types";
import { count, shortVnd, thousands, vnd } from "@repo/app-ui/format";

export const DISCOUNT_OPTIONS = [
  { value: DiscountType.PERCENTAGE, label: "Percentage" },
  { value: DiscountType.FIXED, label: "Amount" },
  { value: DiscountType.FREESHIP, label: "Free shipping" },
];

type Discount = Pick<Voucher, "discountType" | "discountValue">;

/** What a campaign gives, in large and in small letters. */
export const discountParts = ({ discountType, discountValue }: Discount): [big: string, small: string] =>
  discountType === DiscountType.FREESHIP
    ? ["FREE", "Shipping"]
    : [discountType === DiscountType.PERCENTAGE ? `${discountValue || 0}%` : shortVnd(discountValue), "off"];

export const discountOf = (discount: Discount) =>
  discount.discountType === DiscountType.FREESHIP ? "Free shipping" : discountParts(discount).join(" ");

export const minOrderOf = (value?: number) => (value ? `From ${vnd(value)}` : "Any order");

/** Out of `total`; the backend only keeps what is left. */
export function usageOf({ totalQuantity, remainingQuantity }: Pick<Voucher, "totalQuantity" | "remainingQuantity">) {
  const total = totalQuantity ?? 0;
  const used = Math.min(total, Math.max(0, total - (remainingQuantity ?? total)));
  return { used, total, share: total > 0 ? used / total : 0, text: `${thousands(used)} / ${thousands(total)}` };
}

/** For no store in particular: for all of them. */
export const scopeOf = ({ restaurants }: Pick<Voucher, "restaurants">) =>
  restaurants?.length ? count(restaurants.length, "store") : "All stores";

const MINUTE = 60_000;
const pad = (n: number) => String(n).padStart(2, "0");

/** The form works in the time of the phone, `YYYY-MM-DDTHH:mm`; the backend in UTC. */
export function toLocal(value?: string | number) {
  const d = value ? new Date(value) : null;
  if (!d || Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const toUtc = (local: string) => {
  const time = new Date(local);
  return Number.isNaN(time.getTime()) ? "" : time.toISOString();
};

/** The end moves along when the start passes it. */
export function endAfter(start: string, end: string) {
  const from = new Date(start).getTime();
  if (Number.isNaN(from)) return end;
  return new Date(end).getTime() >= from + MINUTE ? end : toLocal(from + MINUTE);
}
