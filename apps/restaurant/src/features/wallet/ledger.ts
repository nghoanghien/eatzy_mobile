import type { FilterGroup, FilterValues } from "@repo/app-ui/kit";
import { dateOf, describeEnds, endsOf, vnd } from "@repo/app-ui/kit";
import { vietnamDay } from "@repo/types/restaurant-contract/time";
import { isWalletCreditType } from "@repo/types";
import { walletFilters, type LedgerEntry, type LedgerParams } from "@/services/restaurant-api/wallet";

export const LEDGER_FILTERS: FilterGroup[] = [
  { id: "days", label: "Time", kind: "days", describe: describeEnds(dateOf) },
  { id: "amounts", label: "Amount", kind: "amounts", describe: describeEnds((value) => vnd(Number(value))) },
  {
    id: "status",
    label: "Status",
    kind: "one",
    options: [
      { value: "SUCCESS", label: "Success" },
      { value: "PENDING", label: "Processing" },
      { value: "FAILED", label: "Failed" },
    ],
  },
  {
    id: "flow",
    label: "Cash flow",
    kind: "one",
    options: [
      { value: "IN", label: "Money in" },
      { value: "OUT", label: "Money out" },
    ],
  },
];

/** What is chosen, in the words of the server. */
export function ledgerQuestion(values: FilterValues, search: string): LedgerParams {
  // A quote would end the text inside the filter
  const wanted = search.replace(/['\\]/g, "").trim();
  const [from, to] = endsOf(values.days?.[0]);
  const [least, most] = endsOf(values.amounts?.[0]);
  const flow = values.flow?.[0];
  const { filter } = walletFilters({
    search: "",
    transactionId: "",
    direction: flow === "IN" || flow === "OUT" ? flow : "ALL",
    status: values.status?.[0] ?? "",
  });
  // Money that goes out has a minus
  const between =
    flow === "OUT"
      ? [least && `amount <= -${least}`, most && `amount >= -${most}`]
      : [least && `amount >= ${least}`, most && `amount <= ${most}`];
  const parts = [
    filter,
    from && `createdAt >: '${vietnamDay(from)}'`,
    to && `createdAt <: '${vietnamDay(to, true)}'`,
    ...between,
  ].filter(Boolean);
  return {
    sort: "createdAt,desc",
    filter: parts.join(" and ") || undefined,
    search: wanted || undefined,
    transactionId: /^[1-9]\d{0,14}$/.test(wanted) ? Number(wanted) : undefined,
  };
}

const NAMES: Record<string, string> = {
  DEPOSIT: "Deposit",
  DEPOSIT_VNPAY: "VNPay deposit",
  REFUND: "Refund",
  RESTAURANT_EARNING: "Order earning",
  VNPAY_RECEIVED: "VNPay received",
  PAYMENT_RECEIVED: "Payment received",
  COD_RECEIVED: "Cash received",
  WITHDRAWAL: "Withdrawal",
  PAYMENT: "Payment",
  COMMISSION_PAID: "Commission",
};
export const typeOf = (type: string) => NAMES[type] ?? type.replace(/_/g, " ").toLowerCase();

export const isIncoming = (row: LedgerEntry) =>
  row.amount !== 0 ? row.amount > 0 : isWalletCreditType(row.transactionType);
