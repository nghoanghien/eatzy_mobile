import type { WalletTransactionResponse, WalletTransactionsBackendRes } from "@repo/types";

export const FINANCE_EXPORT_LIMIT = 500;
const PAGE = 100;

export const FINANCE_EXPORT_COLUMNS = {
  id: "Transaction ID",
  createdAt: "Time",
  transactionType: "Type",
  status: "Status",
  userName: "Wallet Owner",
  description: "Description",
  amount: "Amount (VND)",
  balanceAfter: "Balance After (VND)",
} as const;

export type FinanceExportColumn = keyof typeof FINANCE_EXPORT_COLUMNS;
export const ALL_COLUMNS = Object.keys(FINANCE_EXPORT_COLUMNS) as FinanceExportColumn[];

type Query = { search?: string; filter?: string; sort?: string };
type FetchPage = (params: Query & { page: number; size: number }) => Promise<WalletTransactionsBackendRes>;

const CHANGED = "The transactions just changed during the export. Please try again.";
const INCOMPLETE = "The download is incomplete. Please try again.";

/** The whole ledger, or nothing: the pages are not one snapshot, so any sign of a change in between ends it. */
export async function loadFinanceExport(fetchPage: FetchPage, query: Query) {
  const rows: WalletTransactionResponse[] = [];
  const ids = new Set<number>();
  let expectedTotal: number | undefined;
  for (let page = 1; page <= FINANCE_EXPORT_LIMIT / PAGE; page++) {
    const { data } = await fetchPage({ ...query, page, size: PAGE });
    if (!data || !Array.isArray(data.result) || !data.meta) throw new Error(INCOMPLETE);
    const { total } = data.meta;
    if (!Number.isSafeInteger(total) || total < 0 || data.meta.page !== page) throw new Error(INCOMPLETE);
    if (total > FINANCE_EXPORT_LIMIT) {
      throw new Error(
        `At most ${FINANCE_EXPORT_LIMIT} rows can be exported, and there are ${total}. Add a filter first.`,
      );
    }
    if (expectedTotal !== undefined && total !== expectedTotal) throw new Error(CHANGED);
    expectedTotal = total;
    for (const row of data.result) {
      if (ids.has(row.id)) throw new Error(CHANGED);
      ids.add(row.id);
      rows.push(row);
    }
    if (rows.length === total) return rows;
    if (rows.length > total || data.result.length === 0) throw new Error(INCOMPLETE);
  }
  throw new Error(INCOMPLETE);
}

function cell(value: unknown): string {
  let text = value == null ? "" : String(value);
  // Quotes alone do not stop a spreadsheet from running a text as a formula
  if (typeof value !== "number" && (/^\s*[=+@-]/.test(text) || /^[\t\r\n]/.test(text))) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

/** Starts with a byte order mark, without which Excel breaks the Vietnamese letters. */
export function financeCsv(rows: WalletTransactionResponse[], columns: readonly FinanceExportColumn[]): string {
  if (
    !columns.length ||
    new Set(columns).size !== columns.length ||
    columns.some((key) => !ALL_COLUMNS.includes(key))
  ) {
    throw new Error("Choose at least one valid column.");
  }
  const lines = [
    columns.map((key) => cell(FINANCE_EXPORT_COLUMNS[key])),
    ...rows.map((row) =>
      columns.map((key) =>
        cell(key === "userName" ? (row.wallet.user.name ?? `User #${row.wallet.user.id}`) : row[key]),
      ),
    ),
  ];
  return `\uFEFF${lines.map((line) => line.join(",")).join("\r\n")}\r\n`;
}

export const financeFileName = (now = new Date()) =>
  `eatzy-transactions-${now.toISOString().slice(0, 19).replace(/[:T]/g, "-")}.csv`;
