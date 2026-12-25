import { WALLET_CREDIT_TYPES, WalletTransactionStatus, WalletTransactionType } from "@repo/types";
import { ArrowDownLeft, ArrowUpRight, Ban, Clock, HandCoins, Receipt, RefreshCw, type LucideIcon } from "@repo/ui";

/** `21:40 25/12/2026` */
export const formatTxDate = (iso: string) => {
  const date = new Date(iso);
  const time = date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  return `${time} ${date.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" })}`;
};

export function getTransactionIcon(type: string, status: string): LucideIcon {
  if (status === WalletTransactionStatus.FAILED) return Ban;
  if (status === WalletTransactionStatus.PENDING) return Clock;
  switch (type) {
    case WalletTransactionType.DEPOSIT:
    case WalletTransactionType.DEPOSIT_VNPAY:
      return ArrowDownLeft;
    case WalletTransactionType.WITHDRAWAL:
      return ArrowUpRight;
    case WalletTransactionType.PAYMENT:
      return Receipt;
    case WalletTransactionType.REFUND:
      return HandCoins;
    default:
      return RefreshCw;
  }
}

export const isCredit = (type: string) => (WALLET_CREDIT_TYPES as readonly string[]).includes(type);
