import { z } from "@repo/lib/zod";
import { WALLET_CREDIT_TYPES, WALLET_DEBIT_TYPES } from "@repo/types";
import { decodePage } from "./decoders";
import { schemaDecoder } from "./reports";
import { RestaurantApiError } from "./errors";
const id = z.number().int().positive().safe();
const instant = z.string().datetime({ offset: true });
const walletSchema = z.object({ id, userId: id, balance: z.number().finite() });
const transactionSchema = z.object({
  id,
  wallet: z.object({ id, user: z.object({ id, name: z.string().nullable() }) }),
  order: z.object({ id }).nullable(),
  amount: z.number().finite(),
  transactionType: z.string(),
  description: z.string(),
  status: z.string(),
  balanceAfter: z.number().finite(),
  createdAt: instant,
  transactionDate: instant,
});
export type WalletDto = z.infer<typeof walletSchema>;
export type LedgerEntry = z.infer<typeof transactionSchema>;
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
    throw new RestaurantApiError("Tham số lịch sử ví không hợp lệ.", 400);
  return { ...params, page, size, sort };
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
    throw new RestaurantApiError("Chiều giao dịch không hợp lệ.", 400);
  if (input.transactionId && !/^[1-9]\d*$/.test(input.transactionId))
    throw new RestaurantApiError("ID giao dịch phải là số nguyên dương.", 400);
  if (input.status && !["SUCCESS", "PENDING", "FAILED"].includes(input.status))
    throw new RestaurantApiError("Trạng thái giao dịch không hợp lệ.", 400);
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
// Display direction follows the documented type groups; raw amount remains available in details/CSV.
export function ledgerDelta(
  entry: Pick<LedgerEntry, "transactionType" | "amount">,
): number | null {
  if (creditTypes.some((type) => type === entry.transactionType))
    return Math.abs(entry.amount);
  if (debitTypes.some((type) => type === entry.transactionType))
    return -Math.abs(entry.amount);
  return null;
}
