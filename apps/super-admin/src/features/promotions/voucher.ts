import { DiscountType, type Voucher } from "@repo/types";
import { shortVnd, thousands, vnd } from "@/shared/format";

export const DISCOUNT_OPTIONS = [
  { value: DiscountType.PERCENTAGE, label: "Phần trăm" },
  { value: DiscountType.FIXED, label: "Số tiền" },
  { value: DiscountType.FREESHIP, label: "Miễn phí giao" },
];

type Discount = Pick<Voucher, "discountType" | "discountValue">;

export const discountOf = ({ discountType, discountValue }: Discount) =>
  discountType === DiscountType.FREESHIP
    ? "Freeship"
    : discountType === DiscountType.PERCENTAGE
      ? `Giảm ${discountValue || 0}%`
      : `Giảm ${shortVnd(discountValue)}`;

export const minOrderOf = (value?: number) => (value ? `Đơn từ ${vnd(value)}` : "Mọi giá trị đơn");

/** Out of `total`; the backend only keeps what is left. */
export function usageOf({ totalQuantity, remainingQuantity }: Pick<Voucher, "totalQuantity" | "remainingQuantity">) {
  const total = totalQuantity ?? 0;
  const used = Math.min(total, Math.max(0, total - (remainingQuantity ?? total)));
  return { used, total, share: total > 0 ? used / total : 0, text: `${thousands(used)} / ${thousands(total)}` };
}

/** For no store in particular: for all of them. */
export const scopeOf = ({ restaurants }: Pick<Voucher, "restaurants">) =>
  restaurants?.length ? `${restaurants.length} cửa hàng` : "Toàn hệ thống";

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
