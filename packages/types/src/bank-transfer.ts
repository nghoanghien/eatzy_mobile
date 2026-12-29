/** Where to send the money, and what to write on it so that it is recognized. */
export type BankTransfer = {
  /** Short code of the bank at VietQR, such as `MB`. */
  bankCode: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  content: string;
  /** Picture of the VietQR code, with the amount and the content in it. */
  qrUrl: string;
};

/** How far a payment by bank transfer is, whatever it is for. */
export type TransferState = {
  /** `WAITING_PAYMENT` as long as it can be paid, then `PAID` or something else. */
  status: string;
  amount: number;
  expiresAt: string | null;
  /** A transfer came in that is not of this amount; an admin looks at it. */
  needsReview: boolean;
  /** `null` once nobody should pay any more. */
  transfer: BankTransfer | null;
};

/** GET /api/v1/payment/sepay/orders/:id */
export type BankTransferPayment = TransferState & { orderId: number };

/** Money for the own wallet. /api/v1/payment/sepay/top-ups */
export type TopUp = TransferState & { id: number };
