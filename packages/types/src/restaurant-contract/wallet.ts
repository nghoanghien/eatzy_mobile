import type {
  WalletResponse,
  WalletTransactionResponse,
} from "../wallet/types";
import { WALLET_CREDIT_TYPES, WALLET_DEBIT_TYPES } from "../wallet/enums";
import { schema, record, integer, text, numeric, instant } from "./schema";
import { decodePage } from "./decoders";
import { schemaDecoder } from "./reports";
import { RestaurantApiError } from "./errors";
export type WalletDto = WalletResponse;
export type LedgerEntry = WalletTransactionResponse;
const walletSchema = schema<WalletDto>((input) => {
  const row = record(input),
    user = record(row.user);
  integer(row.id, 1);
  numeric(row.balance);
  integer(user.id, 1);
  text(user.email);
  text(user.name);
  return {
    id: integer(row.id, 1),
    balance: numeric(row.balance),
    user: {
      id: integer(user.id, 1),
      email: text(user.email),
      name: text(user.name),
    },
  };
});
const transactionSchema = schema<LedgerEntry>((input) => {
  const row = record(input),
    wallet = record(row.wallet),
    user = record(wallet.user);
  integer(row.id, 1);
  integer(wallet.id, 1);
  integer(user.id, 1);
  text(user.name);
  if (row.order !== null) integer(record(row.order).id, 1);
  numeric(row.amount);
  numeric(row.balanceAfter);
  for (const key of ["transactionType", "description", "status"])
    text(row[key]);
  instant(row.createdAt);
  instant(row.transactionDate);
  return {
    id: integer(row.id, 1),
    wallet: {
      id: integer(wallet.id, 1),
      user: { id: integer(user.id, 1), name: text(user.name) },
    },
    order: row.order === null ? null : { id: integer(record(row.order).id, 1) },
    amount: numeric(row.amount),
    balanceAfter: numeric(row.balanceAfter),
    transactionType: text(row.transactionType),
    description: text(row.description),
    status: text(row.status),
    createdAt: instant(row.createdAt),
    transactionDate: instant(row.transactionDate),
  };
});
export const decodeWallet = schemaDecoder(walletSchema);
export const decodeLedgerEntry = schemaDecoder(transactionSchema);
export const decodeLedger = decodePage(decodeLedgerEntry);
export const creditTypes = WALLET_CREDIT_TYPES;
export const debitTypes = WALLET_DEBIT_TYPES;
export const ledgerSortFields = [
  "id",
  "createdAt",
  "transactionDate",
  "amount",
  "balanceAfter",
  "transactionType",
  "status",
  "orderId",
] as const;
export type LedgerParams = {
  page?: number;
  size?: number;
  sort?: string;
  filter?: string;
  search?: string;
  transactionId?: number;
};
export function ledgerParams(params: LedgerParams = {}): LedgerParams {
  const page = params.page ?? 1,
    size = params.size ?? 20,
    sort = params.sort ?? "createdAt,desc";
  const [field, direction, extra] = sort.split(",");
  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    !Number.isSafeInteger(size) ||
    size < 1 ||
    size > 100 ||
    !ledgerSortFields.some((value) => value === field) ||
    !["asc", "desc"].includes(direction ?? "") ||
    extra !== undefined ||
    (params.transactionId !== undefined &&
      (!Number.isSafeInteger(params.transactionId) ||
        params.transactionId < 1)) ||
    (params.search !== undefined && params.search.length > 100)
  )
    throw new RestaurantApiError("This page of transactions is not valid.", 400);
  const search = params.search?.trim();
  if (search && /['\\\u0000-\u001f]/.test(search))
    throw new RestaurantApiError(
      "The search has a character that cannot be used.",
      400,
    );
  const terms = [
    params.transactionId === undefined ? "" : `id ~ '${params.transactionId}'`,
    search ? `description ~ '*${search}*'` : "",
  ].filter(Boolean);
  const searched = terms.length > 1 ? `(${terms.join(" or ")})` : terms[0];
  const filter =
    params.filter && searched
      ? `${params.filter} and ${searched}`
      : params.filter || searched;
  return { page, size, sort, ...(filter === undefined ? {} : { filter }) };
}
export type WalletFilters = {
  search: string;
  transactionId: string;
  direction: "ALL" | "IN" | "OUT";
  status: string;
  sort?: string;
};
export function walletFilters(input: WalletFilters): LedgerParams {
  if (!["ALL", "IN", "OUT"].includes(input.direction))
    throw new RestaurantApiError("The direction of the transaction is not valid.", 400);
  if (input.transactionId && !/^[1-9]\d*$/.test(input.transactionId))
    throw new RestaurantApiError("The id of a transaction is a positive number.", 400);
  if (input.status && !["SUCCESS", "PENDING", "FAILED"].includes(input.status))
    throw new RestaurantApiError("The status of the transaction is not valid.", 400);
  const types =
    input.direction === "IN"
      ? creditTypes
      : input.direction === "OUT"
        ? debitTypes
        : [];
  const clauses = [
    types.length
      ? `(${types.map((type) => `transactionType:'${type}'`).join(" or ")})`
      : "",
    input.status ? `status:'${input.status}'` : "",
  ].filter(Boolean);
  return ledgerParams({
    sort: input.sort,
    search: input.search || undefined,
    transactionId: input.transactionId
      ? Number(input.transactionId)
      : undefined,
    filter: clauses.join(" and ") || undefined,
  });
}
// The web transaction mapper determines direction from the signed wire amount.
export function ledgerDelta(
  entry: Pick<LedgerEntry, "transactionType" | "amount">,
): number | null {
  return entry.amount;
}
