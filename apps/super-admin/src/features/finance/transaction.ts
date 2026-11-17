import { isWalletCreditType, type WalletTransactionResponse } from "@repo/types";

const NAMES: Record<string, string> = {
  DEPOSIT: "Nạp tiền",
  DEPOSIT_VNPAY: "Nạp qua VNPay",
  REFUND: "Hoàn tiền",
  DELIVERY_EARNING: "Thu nhập giao hàng",
  RESTAURANT_EARNING: "Doanh thu cửa hàng",
  VNPAY_RECEIVED: "Nhận từ VNPay",
  PAYMENT_RECEIVED: "Nhận thanh toán",
  COD_RECEIVED: "Nhận tiền COD",
  WITHDRAWAL: "Rút tiền",
  PAYMENT: "Thanh toán",
  COMMISSION_PAID: "Trả hoa hồng",
};

export const TYPE_OPTIONS = Object.entries(NAMES).map(([value, label]) => ({ value, label }));

export const typeOf = (type: string) => NAMES[type] ?? type.replace(/_/g, " ");

/** Into the wallet, or out of it. The sign of the amount itself is not always kept. */
export const isIncoming = (row: WalletTransactionResponse) => isWalletCreditType(row.transactionType);

export const signedAmountOf = (row: WalletTransactionResponse) => Math.abs(row.amount) * (isIncoming(row) ? 1 : -1);

export const ownerOf = ({ wallet: { user } }: WalletTransactionResponse) => user.name ?? `Người dùng #${user.id}`;
