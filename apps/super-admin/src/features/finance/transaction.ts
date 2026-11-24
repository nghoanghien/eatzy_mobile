import { isWalletCreditType, type WalletTransactionResponse } from "@repo/types";

const NAMES: Record<string, string> = {
  DEPOSIT: "Deposit",
  DEPOSIT_VNPAY: "VNPay Deposit",
  REFUND: "Refund",
  DELIVERY_EARNING: "Delivery Earning",
  RESTAURANT_EARNING: "Store Earning",
  VNPAY_RECEIVED: "VNPay Received",
  PAYMENT_RECEIVED: "Payment Received",
  COD_RECEIVED: "COD Received",
  WITHDRAWAL: "Withdrawal",
  PAYMENT: "Payment",
  COMMISSION_PAID: "Commission Paid",
};

export const TYPE_OPTIONS = Object.entries(NAMES).map(([value, label]) => ({ value, label }));

export const typeOf = (type: string) => NAMES[type] ?? type.replace(/_/g, " ");

/** Into the wallet, or out of it. The sign of the amount itself is not always kept. */
export const isIncoming = (row: WalletTransactionResponse) => isWalletCreditType(row.transactionType);

export const signedAmountOf = (row: WalletTransactionResponse) => Math.abs(row.amount) * (isIncoming(row) ? 1 : -1);

export const ownerOf = ({ wallet: { user } }: WalletTransactionResponse) => user.name ?? `User #${user.id}`;
