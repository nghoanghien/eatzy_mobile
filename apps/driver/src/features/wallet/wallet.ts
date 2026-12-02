import {
  WALLET_CREDIT_TYPES,
  WALLET_DEBIT_TYPES,
  isWalletCreditType,
  isWalletDebitType,
  type WalletTransactionResponse,
} from "@repo/types";
import { all, contains, oneOf } from "@repo/api/filter";

export type Flow = "ALL" | "IN" | "OUT";

export const flowQuestion = (flow: Flow, search: string) =>
  all([
    flow === "ALL" ? "" : oneOf("transactionType", [...(flow === "IN" ? WALLET_CREDIT_TYPES : WALLET_DEBIT_TYPES)]),
    contains(["description"], search),
  ]);

/** The type decides; an unknown one goes by its sign. */
export const isIncoming = ({ transactionType: type, amount }: WalletTransactionResponse) =>
  isWalletCreditType(type) || (!isWalletDebitType(type) && amount > 0);
